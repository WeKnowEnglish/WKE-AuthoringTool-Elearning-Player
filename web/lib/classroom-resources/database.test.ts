import { PGlite } from '@electric-sql/pglite';
import { readFileSync } from 'node:fs';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
let db: PGlite;
const teacher = '10000000-0000-4000-8000-000000000001';
beforeAll(async () => {
  db = new PGlite();
  await db.exec(`create role anon; create role authenticated; create role service_role bypassrls;
    create schema auth; create table auth.users(id uuid primary key); insert into auth.users values('${teacher}');`);
  await db.exec(readFileSync(new URL('../../supabase/migrations/20261227010000_classroom_resources.sql', import.meta.url), 'utf8'));
}, 30000);
afterAll(async () => { await db.close(); });
describe('native activities durable storage', () => {
  it('adds stable selection without rewriting existing room rows or expanding privileges', async () => {
    const resource = (await db.query<{ id: string }>(
      "insert into classroom_resources(teacher_id,kind,title,state) values($1,'presentation','Legacy deck','AAA=') returning id",
      [teacher])).rows[0].id;
    await db.query("insert into classroom_resource_rooms(room_id,teacher_id,resource_id,slide_index) values('vcs_legacy',$1,$2,2)", [teacher, resource]);
    const migration = readFileSync(new URL('../../supabase/migrations/20261228110000_classroom_resource_stable_slide_id.sql', import.meta.url), 'utf8');
    await db.exec(migration); await db.exec(migration);
    const old = (await db.query("select slide_index,slide_id,slide_content_revision from classroom_resource_rooms where room_id='vcs_legacy'")).rows[0];
    expect(old).toMatchObject({ slide_index: 2, slide_id: null, slide_content_revision: 0 });
    await db.query("update classroom_resource_rooms set slide_id='slide-stable',slide_content_revision=4 where room_id='vcs_legacy'");
    expect((await db.query("select slide_id,slide_content_revision from classroom_resource_rooms where room_id='vcs_legacy'")).rows[0]).toMatchObject({ slide_id: 'slide-stable', slide_content_revision: 4 });
    await expect(db.query("update classroom_resource_rooms set slide_id='' where room_id='vcs_legacy'")).rejects.toThrow('constraint');
    await db.query("delete from classroom_resource_rooms where room_id='vcs_legacy'");
    await db.query("delete from classroom_resources where id=$1",[resource]);
  });
  it('stores both room contracts without changing existing class or Beta tables', async () => {
    const resource = (await db.query<{ id: string }>(`insert into classroom_resources(teacher_id,kind,title,state) values($1,'document','Class writing','AAA=') returning id`, [teacher])).rows[0].id;
    for (const room of ['vcs_synthetic', '20000000-0000-4000-8000-000000000001']) await db.query('insert into classroom_resource_rooms(room_id,teacher_id,resource_id) values($1,$2,$3)', [room,teacher,resource]);
    expect((await db.query('select * from classroom_resource_rooms')).rows).toHaveLength(2);
    const first = await db.query('update classroom_resources set revision=1 where id=$1 and revision=0 returning id', [resource]);
    const stale = await db.query('update classroom_resources set revision=1 where id=$1 and revision=0 returning id', [resource]);
    expect(first.rows).toHaveLength(1); expect(stale.rows).toHaveLength(0);
  });
  it('blocks direct anonymous and authenticated reads and writes, including collaboration history', async () => {
    for (const role of ['anon','authenticated']) for (const table of ['classroom_resources','classroom_resource_rooms','classroom_resource_uses']) {
      await expect(db.transaction(async tx => { await tx.exec(`set local role ${role}`); await tx.query(`select * from ${table}`); })).rejects.toThrow('permission denied');
      await expect(db.transaction(async tx => { await tx.exec(`set local role ${role}`); await tx.query(`delete from ${table}`); })).rejects.toThrow('permission denied');
    }
  });
});
