import { PGlite } from "@electric-sql/pglite";
import { readFileSync } from "node:fs";
import { afterAll, beforeAll, beforeEach, expect, it } from "vitest";

// Transient in-memory engine only: no URL, disk database, shared service or real
// identity. Execute the checked-in reward/completion SQL without changing it.
let db: PGlite;
const learner = "10000000-0000-4000-8000-000000000001";
const outsider = "10000000-0000-4000-8000-000000000002";
const assignment = "20000000-0000-4000-8000-000000000001";
const nextAssignment = "20000000-0000-4000-8000-000000000002";
const classroom = "30000000-0000-4000-8000-000000000001";
beforeAll(async () => {
  db = new PGlite();
  await db.exec(`create role authenticated; create schema auth;
    create table auth.users(id uuid primary key);
    create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('test.student_id',true),'')::uuid$$;
    create function public.is_student() returns boolean language sql stable as $$select current_setting('test.role',true)='student'$$;
    create table public.class_homework(id uuid primary key,class_id uuid,status text,target_student_ids uuid[]);
    create table public.class_enrollments(class_id uuid,student_id uuid,primary key(class_id,student_id));
    create table public.class_homework_completions(homework_id uuid,student_id uuid,finished_at timestamptz,questions_total integer,correct_count integer,updated_at timestamptz,primary key(homework_id,student_id));`);
  for (const file of ["134_primary_player_rewards.sql", "135_atomic_primary_homework_completion.sql", "136_guard_legacy_homework_rewards.sql"]) {
    await db.exec(readFileSync(new URL(`../../supabase/migrations/${file}`, import.meta.url), "utf8"));
  }
  await db.query("insert into auth.users values($1),($2)", [learner, outsider]);
}, 30_000);
afterAll(async () => { await db.close(); });
beforeEach(async () => {
  await db.exec("truncate primary_reward_events,primary_player_profiles,class_homework_completions,class_enrollments,class_homework");
  await db.query("select set_config('test.student_id',$1,false),set_config('test.role','student',false)", [learner]);
  await db.query("insert into class_homework values($1,$3,'assigned',null),($2,$3,'assigned',null)", [assignment, nextAssignment, classroom]);
  await db.query("insert into class_enrollments values($1,$2)", [classroom, learner]);
});
type Receipt = { finishedAt: string; rewardReceipt: { duplicate: boolean; eventId: string; profile: { totalXp: number; goldBalance: number } } };
async function finish(id = assignment, questions = 4): Promise<Receipt> {
  const result = await db.query<{ receipt: Receipt }>("select public.complete_primary_homework($1::uuid,$2::integer) as receipt", [id, questions]);
  return result.rows[0].receipt;
}
async function counts() {
  return (await db.query<{ completions: number; events: number }>("select (select count(*)::int from class_homework_completions) as completions,(select count(*)::int from primary_reward_events) as events")).rows[0];
}
it("keeps one completion and reward when a response is lost and the same attempt is retried", async () => {
  const first = await finish(), retry = await finish(assignment, 2);
  expect(first.rewardReceipt.duplicate).toBe(false); expect(retry.rewardReceipt.duplicate).toBe(true);
  expect(retry.finishedAt).toBe(first.finishedAt);
  expect(retry.rewardReceipt.profile).toEqual(first.rewardReceipt.profile);
  expect(await counts()).toEqual({ completions: 1, events: 1 });
  expect((await db.query<{ questions_total: number }>("select questions_total from class_homework_completions")).rows[0].questions_total).toBe(4);
});
it("keeps queued duplicate calls idempotent and permits a distinct next assignment", async () => {
  const results = await Promise.all([finish(), finish()]);
  expect(results.map(result => result.rewardReceipt.duplicate).sort()).toEqual([false, true]);
  const next = await finish(nextAssignment);
  expect(next.rewardReceipt.duplicate).toBe(false); expect(next.rewardReceipt.eventId).not.toBe(results[0].rewardReceipt.eventId);
  expect(await counts()).toEqual({ completions: 2, events: 2 });
  // PGlite queues these calls; this is not proof of multi-connection isolation.
});
it.each(["anonymous", "teacher", "outside-class", "untargeted", "empty-targets", "unassigned"])("denies %s before any completion or reward", async reason => {
  if (reason === "anonymous") await db.exec("select set_config('test.student_id','',false)");
  if (reason === "teacher") await db.exec("select set_config('test.role','teacher',false)");
  if (reason === "outside-class") await db.query("select set_config('test.student_id',$1,false)", [outsider]);
  if (reason === "untargeted") await db.query("update class_homework set target_student_ids=array[$1::uuid]", [outsider]);
  if (reason === "empty-targets") await db.exec("update class_homework set target_student_ids='{}'::uuid[]");
  if (reason === "unassigned") await db.exec("update class_homework set status='draft'");
  await expect(finish()).rejects.toThrow(); expect(await counts()).toEqual({ completions: 0, events: 0 });
});
it("does not award a new reward when a legacy completion already exists", async () => {
  await db.query("insert into class_homework_completions values($1,$2,now(),4,0,now())", [assignment, learner]);
  const retry = await finish();
  expect(retry.rewardReceipt.duplicate).toBe(true); expect(await counts()).toEqual({ completions: 1, events: 0 });
});
