"use client";
// Compatibility adapter for older fixture/integration imports. Product routes
// import the canonical component directly; there is no second media renderer.
import { ClassroomDailyMedia, type ClassroomDailyMediaProps } from "@/components/virtual-classroom/daily/ClassroomDailyMedia";
type Props = ClassroomDailyMediaProps & {
  betaInk?: ClassroomDailyMediaProps["sharedInkController"];
  onBetaCall?: ClassroomDailyMediaProps["onCall"];
  onBetaShareFocus?: ClassroomDailyMediaProps["onShareFocus"];
  onBetaLeave?: ClassroomDailyMediaProps["onLeave"];
};
export function BetaDailyStudyMedia({ betaInk, onBetaCall, onBetaShareFocus, onBetaLeave, ...props }: Props) {
  return <ClassroomDailyMedia {...props} sharedInkController={betaInk ?? props.sharedInkController}
    onCall={onBetaCall ?? props.onCall} onShareFocus={onBetaShareFocus ?? props.onShareFocus} onLeave={onBetaLeave ?? props.onLeave} />;
}
