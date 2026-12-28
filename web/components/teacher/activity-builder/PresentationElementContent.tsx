import type { CSSProperties, ReactNode } from 'react';
import type { LearningTrackPresentationElement } from '@/lib/learning-tracks/composition-types';
import { isLessonMediaImageUrl } from '@/lib/learning-tracks/presentation-elements';

/** Shared inside authoring, slide thumbnails and presented classroom slides.
 * The enclosing slide frame is a 16:9 inline-size container. Every authored
 * length scales from 960 virtual pixels, independent of viewer or role. */
export function PresentationElementContent({ element, children }: {
  element: LearningTrackPresentationElement; children?: ReactNode;
}) {
  const border = element.borderWidthPx;
  const common: CSSProperties = {
    opacity: element.opacity ?? 1,
    boxSizing: 'border-box',
    ...(border != null ? { border: `calc(${border} * 100cqw / 960) solid ${element.borderColor ?? '#475569'}` } : {}),
  };
  if (element.kind === 'text') {
    const hasCard = element.showCard;
    return <div className="flex h-full w-full items-center justify-center overflow-hidden whitespace-pre-wrap break-words"
      style={{
        ...common, color: element.textColor, fontSize: `calc(${element.textSizePx} * 100cqw / 960)`, lineHeight: 1.2,
        fontFamily: 'ui-sans-serif, system-ui, -apple-system, Segoe UI, sans-serif',
        fontWeight: element.fontWeight === 'normal' ? 400 : element.fontWeight === 'bold' ? 700 : 600,
        fontStyle: element.fontStyle ?? 'normal', textAlign: element.textAlign ?? 'center',
        background: element.fillColor ?? (hasCard ? 'rgba(255,255,255,.9)' : 'transparent'),
        borderRadius: 'calc(6 * 100cqw / 960)', paddingInline: 'calc(8 * 100cqw / 960)',
        ...(hasCard && border == null ? { border: 'calc(2 * 100cqw / 960) solid rgba(71,85,105,.4)' } : {}),
      }}>
      {children ?? <span className="w-full min-w-0 overflow-hidden break-words">{element.text}</span>}
    </div>;
  }
  if (element.kind === 'image') {
    // A malicious or stale URL must never initiate an off-site request.
    return isLessonMediaImageUrl(element.imageUrl) ?
      // eslint-disable-next-line @next/next/no-img-element
      <img src={element.imageUrl} alt={element.alt} draggable={false} className="h-full w-full pointer-events-none" style={{ ...common, objectFit: element.imageFit }} /> :
      <div className="flex h-full w-full items-center justify-center bg-slate-100 text-xs text-slate-500">Image unavailable</div>;
  }
  return <div aria-hidden="true" className="h-full w-full" style={{
    ...common, backgroundColor: element.fillColor, borderRadius: element.shape === 'ellipse' ? '9999px' : 'calc(8 * 100cqw / 960)',
  }} />;
}

