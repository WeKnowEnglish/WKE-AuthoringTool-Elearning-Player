import type { ReactNode } from 'react';
import { presentationElementsForSlide } from '@/lib/learning-tracks/presentation-elements';
import { PresentationElementContent } from '@/components/teacher/activity-builder/PresentationElementContent';
import type { LearningTrackPresentationSlide } from '@/lib/learning-tracks/composition-types';

export function PresentationSlideSurface({ slide, thumbnail = false, children }: { slide: LearningTrackPresentationSlide; thumbnail?: boolean; children?: ReactNode }) {
  const canvas = <div data-student-surface aria-label={thumbnail ? undefined : 'Presented slide'} aria-hidden={thumbnail || undefined}
    className={`relative aspect-video overflow-hidden rounded-lg outline outline-1 outline-slate-300 ${thumbnail ? 'w-full' : 'shadow-sm'}`}
    style={{
      backgroundColor: slide.backgroundColor, containerType: 'inline-size',
      ...(thumbnail ? {} : { width: 'max(0px, min(calc(100cqw - 1rem), calc((100cqh - 1rem) * 16 / 9)))' }),
      ...(slide.backgroundImageUrl ? { backgroundImage: `url(${JSON.stringify(slide.backgroundImageUrl)})`, backgroundPosition: 'center', backgroundRepeat: 'no-repeat', backgroundSize: slide.imageFit } : {}),
    }}>
    {presentationElementsForSlide(slide).map(element => <div key={element.id} className="pointer-events-none absolute" style={{
      left: `${element.xPercent}%`, top: `${element.yPercent}%`, width: `${element.widthPercent}%`, height: `${element.heightPercent}%`, zIndex: 10 + element.zIndex,
    }}><PresentationElementContent element={element} /></div>)}
    {children}
  </div>;
  return thumbnail ? canvas : <div className="relative flex min-h-0 flex-1 items-center justify-center overflow-hidden p-2" style={{ containerType: 'size' }}>{canvas}</div>;
}
