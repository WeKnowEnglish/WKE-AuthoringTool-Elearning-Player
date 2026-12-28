import { afterEach, describe, expect, it, vi } from 'vitest';
import { slideSchema } from '@/lib/classroom-resources/model';
import { createPresentationImageElement, createPresentationTextElement } from '@/lib/learning-tracks/presentation-elements';
const base='https://media.supabase.co';
const slide={id:'slide',title:'Example',bodyText:'',backgroundColor:'#ffffff',imageFit:'contain' as const};
const asset={mediaAssetId:'00000000-0000-4000-8000-000000000000',imageUrl:base+'/storage/v1/object/public/lesson_media/u/image.png'};
afterEach(()=>vi.unstubAllEnvs());
describe('classroom slide visual validation',()=>{
  it('accepts optional styling on legacy elements and rejects unbounded values',()=>{
    const text=createPresentationTextElement({id:'one',textAlign:'left',fontWeight:'bold',fontStyle:'italic',opacity:.75,borderColor:'#556677',borderWidthPx:4,fillColor:'#ffffff'});
    expect(slideSchema.safeParse({...slide,elements:[text]}).success).toBe(true);
    expect(slideSchema.safeParse({...slide,elements:[{...text,opacity:1.5}]}).success).toBe(false);
    expect(slideSchema.safeParse({...slide,elements:[{...text,borderWidthPx:100}]}).success).toBe(false);
  });
  it('rejects arbitrary URLs, inline data and non-UUID media references in native room state',()=>{
    vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL',base);
    const image=createPresentationImageElement(asset);
    expect(slideSchema.safeParse({...slide,elements:[image]}).success).toBe(true);
    for(const imageUrl of ['https://evil.example/path.png','data:image/png;base64,AA',asset.imageUrl.replace('lesson_media','private'),asset.imageUrl+'?token=credential']){
      expect(slideSchema.safeParse({...slide,elements:[{...image,imageUrl}]}).success).toBe(false);
    }
    expect(slideSchema.safeParse({...slide,elements:[{...image,mediaAssetId:'unknown'}]}).success).toBe(false);
  });
});
