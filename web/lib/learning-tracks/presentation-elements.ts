import type {
  LearningTrackPresentationElement,
  LearningTrackPresentationShapeElement,
  LearningTrackPresentationImageElement,
  LearningTrackPresentationSlide,
  LearningTrackPresentationTextElement,
} from "@/lib/learning-tracks/composition-types";

function newElementId(prefix: string): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `${prefix}-${crypto.randomUUID().slice(0, 8)}`;
  }
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

export function createPresentationTextElement(
  overrides: Partial<LearningTrackPresentationTextElement> = {},
): LearningTrackPresentationTextElement {
  return {
    id: overrides.id ?? newElementId("text"),
    kind: "text",
    text: overrides.text ?? "New text",
    textColor: overrides.textColor ?? "#0f172a",
    textSizePx: overrides.textSizePx ?? 28,
    showCard: overrides.showCard ?? true,
    xPercent: overrides.xPercent ?? 20,
    yPercent: overrides.yPercent ?? 35,
    widthPercent: overrides.widthPercent ?? 60,
    heightPercent: overrides.heightPercent ?? 22,
    zIndex: overrides.zIndex ?? 1,
    ...(overrides.opacity != null ? { opacity: overrides.opacity } : {}),
    ...(overrides.borderColor ? { borderColor: overrides.borderColor } : {}),
    ...(overrides.borderWidthPx != null ? { borderWidthPx: overrides.borderWidthPx } : {}),
    ...(overrides.textAlign ? { textAlign: overrides.textAlign } : {}),
    ...(overrides.fontWeight ? { fontWeight: overrides.fontWeight } : {}),
    ...(overrides.fontStyle ? { fontStyle: overrides.fontStyle } : {}),
    ...(overrides.fillColor ? { fillColor: overrides.fillColor } : {}),
  };
}
export function createPresentationShapeElement(
  shape: LearningTrackPresentationShapeElement["shape"] = "rectangle",
  overrides: Partial<LearningTrackPresentationShapeElement> = {},
): LearningTrackPresentationShapeElement {
  return {
    id: overrides.id ?? newElementId("shape"),
    kind: "shape",
    shape,
    fillColor: overrides.fillColor ?? "#38bdf8",
    xPercent: overrides.xPercent ?? 30,
    yPercent: overrides.yPercent ?? 30,
    widthPercent: overrides.widthPercent ?? (shape === "ellipse" ? 24 : 40),
    heightPercent: overrides.heightPercent ?? 24,
    zIndex: overrides.zIndex ?? 0,
    ...(overrides.opacity != null ? { opacity: overrides.opacity } : {}),
    ...(overrides.borderColor ? { borderColor: overrides.borderColor } : {}),
    ...(overrides.borderWidthPx != null ? { borderWidthPx: overrides.borderWidthPx } : {}),
  };
}

/** Convert V1 fixed heading/body slides without mutating the saved draft. */
export function presentationElementsForSlide(
  slide: LearningTrackPresentationSlide,
): LearningTrackPresentationElement[] {
  if (slide.elements !== undefined) return slide.elements;

  const elements: LearningTrackPresentationElement[] = [];
  const title = slide.title.trim();
  const bodyText = slide.bodyText.trim();
  if (title) {
    elements.push(
      createPresentationTextElement({
        id: `${slide.id}-title`,
        text: title,
        textSizePx: 40,
        xPercent: 7,
        yPercent: 7,
        widthPercent: 86,
        heightPercent: 15,
        zIndex: 2,
      }),
    );
  }
  if (bodyText) {
    elements.push(
      createPresentationTextElement({
        id: `${slide.id}-body`,
        text: bodyText,
        textColor: "#1e293b",
        textSizePx: 27,
        xPercent: 9,
        yPercent: title ? 28 : 12,
        widthPercent: 82,
        heightPercent: title ? 60 : 76,
        zIndex: 1,
      }),
    );
  }
  return elements;
}

export function clampPresentationElement(
  element: LearningTrackPresentationElement,
): LearningTrackPresentationElement {
  const widthPercent = Math.min(100, Math.max(5, element.widthPercent));
  const heightPercent = Math.min(100, Math.max(5, element.heightPercent));
  return {
    ...element,
    widthPercent,
    heightPercent,
    xPercent: Math.min(100 - widthPercent, Math.max(0, element.xPercent)),
    yPercent: Math.min(100 - heightPercent, Math.max(0, element.yPercent)),
  };
}


/** Existing lesson_media bucket only. Reject credentials, redirects, arbitrary hosts and inline data. */
export function isLessonMediaImageUrl(value: string, supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL): boolean {
  if (!supabaseUrl || value.length > 2_000) return false;
  try {
    const url = new URL(value), base = new URL(supabaseUrl);
    if (url.origin !== base.origin || url.username || url.password || url.search || url.hash) return false;
    if (url.protocol !== "https:" && url.hostname !== "localhost" && url.hostname !== "127.0.0.1") return false;
    const prefix = "/storage/v1/object/public/lesson_media/";
    if (!url.pathname.startsWith(prefix)) return false;
    const path = decodeURIComponent(url.pathname.slice(prefix.length));
    return !/[\\?#]/.test(path) && path.split("/").every(part => part !== "" && part !== "." && part !== "..")
      && /\.(png|jpe?g|gif|webp)$/i.test(path);
  } catch { return false; }
}

export function createPresentationImageElement(
  asset: Pick<LearningTrackPresentationImageElement, "mediaAssetId" | "imageUrl">,
  overrides: Partial<LearningTrackPresentationImageElement> = {},
): LearningTrackPresentationImageElement {
  return {
    id: overrides.id ?? newElementId("image"), kind: "image", ...asset,
    alt: overrides.alt ?? "Slide image", imageFit: overrides.imageFit ?? "contain",
    xPercent: overrides.xPercent ?? 30, yPercent: overrides.yPercent ?? 25,
    widthPercent: overrides.widthPercent ?? 40, heightPercent: overrides.heightPercent ?? 50,
    zIndex: overrides.zIndex ?? 0,
  };
}

export type PresentationAlignment = "left" | "center" | "right" | "top" | "middle" | "bottom";
type Bounds = { left: number; right: number; top: number; bottom: number };
const slideBounds: Bounds = { left: 0, right: 100, top: 0, bottom: 100 };
function boundsOf(elements: LearningTrackPresentationElement[]): Bounds {
  return {
    left: Math.min(...elements.map(e => e.xPercent)),
    right: Math.max(...elements.map(e => e.xPercent + e.widthPercent)),
    top: Math.min(...elements.map(e => e.yPercent)),
    bottom: Math.max(...elements.map(e => e.yPercent + e.heightPercent)),
  };
}
export function alignPresentationElements(elements: LearningTrackPresentationElement[], ids: ReadonlySet<string>, alignment: PresentationAlignment) {
  const selected = elements.filter(e => ids.has(e.id));
  if (!selected.length) return elements;
  const bounds = selected.length === 1 ? slideBounds : boundsOf(selected);
  return elements.map(e => {
    if (!ids.has(e.id)) return e;
    let x = e.xPercent, y = e.yPercent;
    if (alignment === "left") x = bounds.left;
    else if (alignment === "center") x = (bounds.left + bounds.right - e.widthPercent) / 2;
    else if (alignment === "right") x = bounds.right - e.widthPercent;
    else if (alignment === "top") y = bounds.top;
    else if (alignment === "middle") y = (bounds.top + bounds.bottom - e.heightPercent) / 2;
    else if (alignment === "bottom") y = bounds.bottom - e.heightPercent;
    return clampPresentationElement({ ...e, xPercent: x, yPercent: y });
  });
}

/** Equal gaps across selected outer bounds; no changes if overlapping prevents spacing. */
export function distributePresentationElements(elements: LearningTrackPresentationElement[], ids: ReadonlySet<string>, axis: "horizontal" | "vertical") {
  const position = axis === "horizontal" ? "xPercent" : "yPercent";
  const size = axis === "horizontal" ? "widthPercent" : "heightPercent";
  const selected = elements.filter(e => ids.has(e.id)).sort((a, b) => a[position] - b[position]);
  if (selected.length < 3) return elements;
  const start = selected[0][position];
  const end = Math.max(...selected.map(e => e[position] + e[size]));
  const gap = (end - start - selected.reduce((sum, el) => sum + el[size], 0)) / (selected.length - 1);
  if (gap < 0) return elements;
  const positions = new Map<string, number>();
  let next = start;
  selected.forEach(e => { positions.set(e.id, next); next += e[size] + gap; });
  return elements.map(e => positions.has(e.id) ? clampPresentationElement({ ...e, [position]: positions.get(e.id)! }) : e);
}

export function movePresentationElements(elements: LearningTrackPresentationElement[], ids: ReadonlySet<string>, dx: number, dy: number, snap = false) {
  const selected = elements.filter(e => ids.has(e.id));
  if (!selected.length) return { elements, guideX: null, guideY: null };
  const bounds = boundsOf(selected);
  let guideX: number | null = null, guideY: number | null = null;
  if (snap) {
    const snapAxis = (positions: number[], guides: number[], delta: number) => {
      let closest: { correction: number; guide: number } | null = null;
      positions.forEach(position => guides.forEach(guide => {
        const correction = guide - position - delta;
        if (Math.abs(correction) <= 1 && (!closest || Math.abs(correction) < Math.abs(closest.correction))) closest = { correction, guide };
      }));
      return closest as { correction: number; guide: number } | null;
    };
    const other = elements.filter(e => !ids.has(e.id));
    const xPositions = [bounds.left, (bounds.left+bounds.right)/2, bounds.right];
    const yPositions = [bounds.top, (bounds.top+bounds.bottom)/2, bounds.bottom];
    const grid = Array.from({length: 21}, (_,i) => i*5);
    const xGuides = [...grid, ...other.flatMap(e => [e.xPercent,e.xPercent+e.widthPercent/2,e.xPercent+e.widthPercent])];
    const yGuides = [...grid, ...other.flatMap(e => [e.yPercent,e.yPercent+e.heightPercent/2,e.yPercent+e.heightPercent])];
    const x = snapAxis(xPositions, xGuides, dx), y = snapAxis(yPositions, yGuides, dy);
    if (x) { dx += x.correction; guideX = x.guide; }
    if (y) { dy += y.correction; guideY = y.guide; }
  }
  const boundedDx = Math.max(-bounds.left, Math.min(100 - bounds.right, dx));
  const boundedDy = Math.max(-bounds.top, Math.min(100 - bounds.bottom, dy));
  if (boundedDx !== dx) guideX = null;
  if (boundedDy !== dy) guideY = null;
  return { elements: elements.map(e => ids.has(e.id) ? { ...e, xPercent: e.xPercent + boundedDx, yPercent: e.yPercent + boundedDy } : e), guideX, guideY };
}

export function duplicatePresentationElements(elements: LearningTrackPresentationElement[], ids: ReadonlySet<string>, max = 100) {
  const selected = elements.filter(e => ids.has(e.id));
  if (!selected.length || elements.length + selected.length > max) return { elements, ids: new Set<string>() };
  const bounds = boundsOf(selected);
  const dx = bounds.right <= 97 ? 3 : bounds.left >= 3 ? -3 : 0;
  const dy = bounds.bottom <= 97 ? 3 : bounds.top >= 3 ? -3 : 0;
  const z = Math.min(1000-selected.length, Math.max(0, ...elements.map(e => e.zIndex)));
  const copies = [...selected].sort((a,b)=>a.zIndex-b.zIndex).map((e,i)=> ({ ...e, id: newElementId(e.kind), xPercent:e.xPercent+dx, yPercent:e.yPercent+dy, zIndex:z+i+1 }));
  return { elements: [...elements, ...copies], ids: new Set(copies.map(e=>e.id)) };
}
