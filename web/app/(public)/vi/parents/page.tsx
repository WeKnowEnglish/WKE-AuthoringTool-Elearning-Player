import type { Metadata } from "next";
import { FamilyLanding } from "@/components/marketing/FamilyLanding";
import { buildParentLandingMetadata } from "@/lib/seo/parent-landings";

export const metadata: Metadata = buildParentLandingMetadata(
  "vi",
  "Lớp tiếng Anh online cho trẻ em - Luyện giao tiếp cùng giáo viên",
  "Giúp con tự tin giao tiếp tiếng Anh. Tìm hiểu lớp học online cùng giáo viên, gửi yêu cầu tư vấn và thử các hoạt động tiếng Anh miễn phí tại nhà.",
);

export default function VietnameseParentsLandingPage() {
  return <FamilyLanding locale="vi" />;
}
