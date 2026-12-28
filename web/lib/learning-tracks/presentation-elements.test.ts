import { describe, expect, it } from "vitest";
import {
  alignPresentationElements, clampPresentationElement, createPresentationImageElement, createPresentationTextElement, distributePresentationElements, duplicatePresentationElements, isLessonMediaImageUrl, movePresentationElements,
  createPresentationShapeElement,
  presentationElementsForSlide,
} from "@/lib/learning-tracks/presentation-elements";

describe("learning-track presentation elements", () => {
  it("migrates legacy heading and body fields into movable text elements", () => {
    const elements = presentationElementsForSlide({
      id: "slide-one",
      title: "A heading",
      bodyText: "A useful explanation.",
      backgroundColor: "#ffffff",
      imageFit: "cover",
    });
    expect(elements).toHaveLength(2);
    expect(elements.map((element) => element.kind)).toEqual(["text", "text"]);
    expect(elements[0]).toMatchObject({ text: "A heading", textSizePx: 40 });
  });

  it("honours an intentionally empty editable canvas", () => {
    expect(
      presentationElementsForSlide({
        id: "blank",
        title: "Legacy title should not return",
        bodyText: "Legacy body should not return",
        backgroundColor: "#ffffff",
        imageFit: "cover",
        elements: [],
      }),
    ).toEqual([]);
  });

  it("clamps moved and resized shapes inside the slide", () => {
    const shape = createPresentationShapeElement("ellipse", {
      xPercent: 95,
      yPercent: -10,
      widthPercent: 30,
      heightPercent: 120,
    });
    expect(clampPresentationElement(shape)).toMatchObject({
      xPercent: 70,
      yPercent: 0,
      widthPercent: 30,
      heightPercent: 100,
    });
  });
});

describe('slide alignment and safe media', () => {
  const a = createPresentationTextElement({ id: 'a', xPercent: 10, yPercent: 12, widthPercent: 20, heightPercent: 22 });
  const b = createPresentationShapeElement('rectangle', { id: 'b', xPercent: 40, yPercent: 35, widthPercent: 10, heightPercent: 10 });
  const c = createPresentationShapeElement('ellipse', { id: 'c', xPercent: 75, yPercent: 75, widthPercent: 15, heightPercent: 10 });
  const source = [a,b,c];
  it('aligns a single item to the entire canvas', () => {
    expect(alignPresentationElements(source,new Set(['a']),'center')[0].xPercent).toBe(40);
    expect(alignPresentationElements(source,new Set(['a']),'bottom')[0].yPercent).toBe(78);
    expect(alignPresentationElements(source,new Set(['a']),'left')[1]).toEqual(b);
  });
  it('aligns selected objects with different dimensions without changing their sizes', () => {
    const left = alignPresentationElements(source,new Set(['a','b']),'left');
    expect(left.map(e=>e.xPercent)).toEqual([10,10,75]);
    const right = alignPresentationElements(source,new Set(['a','b']),'right');
    expect(right.map(e=>e.xPercent)).toEqual([30,40,75]);
    expect(right.map(e=>e.widthPercent)).toEqual([20,10,15]);
    const top = alignPresentationElements(source,new Set(['a','b']),'top');
    expect(top.map(e=>e.yPercent)).toEqual([12,12,75]);
  });
  it('distributes equal gaps across the selected outer bounds, not equal origins', () => {
    const spaced = distributePresentationElements(source,new Set(['a','b','c']),'horizontal');
    expect(spaced[0].xPercent).toBe(10);
    expect(spaced[2].xPercent).toBe(75);
    expect(spaced[1].xPercent - (spaced[0].xPercent+spaced[0].widthPercent)).toBe(spaced[2].xPercent-(spaced[1].xPercent+spaced[1].widthPercent));
  });
  it('moves multiple items as a rigid group and clamps at the canvas', () => {
    const moved=movePresentationElements(source,new Set(['a','b']),100,0);
    expect(moved.elements.map(e=>e.xPercent)).toEqual([60,90,75]);
    const snap=movePresentationElements(source,new Set(['a']),9.4,0,true);
    expect(snap.elements[0].xPercent).toBe(20);
    expect(snap.guideX).not.toBeNull();
  });
  it('duplicates the selected group with fresh IDs and unchanged relative spacing', () => {
    const result=duplicatePresentationElements(source,new Set(['a','b']));
    expect(result.elements).toHaveLength(5);
    expect(result.ids.size).toBe(2);
    expect(Math.abs(result.elements[4].xPercent-result.elements[3].xPercent)).toBe(30);
    expect(result.elements.slice(0,3)).toEqual(source);
    expect(duplicatePresentationElements(source,new Set(['a','b']),4).elements).toBe(source);
  });
  it('permits the approved public raster media bucket, rejecting external or inline URLs', () => {
    const base='https://example.supabase.co', good=base+'/storage/v1/object/public/lesson_media/teacher/picture.png';
    expect(isLessonMediaImageUrl(good,base)).toBe(true);
    for(const unsafe of ['data:image/png;base64,AAA', good+'?token=secret',good.replace('example.supabase.co','evil.example'), good.replace('lesson_media','secret'), good.replace('picture.png','picture.svg'), 'https://user:pass@example.supabase.co/storage/v1/object/public/lesson_media/picture.png',good.replace('teacher','%2e%2e%2fprivate')]) {
      expect(isLessonMediaImageUrl(unsafe,base)).toBe(false);
    }
    expect(createPresentationImageElement({mediaAssetId:'00000000-0000-4000-8000-000000000000',imageUrl:good})).toMatchObject({kind:'image',imageFit:'contain',alt:'Slide image'});
  });
});
