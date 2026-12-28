import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, BookOpen, House } from "lucide-react";
import { TrackedMarketingLink } from "@/components/landing/HomepageAnalytics";
import { AdultContactForm } from "@/components/marketing/AdultContactForm";
import { buildParentLandingMetadata } from "@/lib/seo/parent-landings";
import { buildBreadcrumbJsonLd } from "@/lib/seo/json-ld";

export const metadata: Metadata = buildParentLandingMetadata(
  "vi",
  "Lớp tiếng Anh online cho trẻ em - Luyện giao tiếp cùng giáo viên",
  "Giúp con tự tin giao tiếp tiếng Anh. Tìm hiểu lớp học online cùng giáo viên, gửi yêu cầu tư vấn và thử các hoạt động tiếng Anh miễn phí tại nhà.",
);

const breadcrumbJsonLd = buildBreadcrumbJsonLd([
  { name: "WeKnow English", path: "/" },
  { name: "Dành cho phụ huynh", path: "/vi/parents" },
]);
const shell = "mx-auto max-w-[1320px] px-4 sm:px-8";
const secondary = "inline-flex min-h-11 items-center gap-2 rounded-sm text-sm font-bold text-[#205b78] underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#236580]";

export default function VietnameseParentsLandingPage() {
  return (
    <div lang="vi" className="min-h-dvh bg-[#f7f5f0] text-[#17354a]">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd).replace(/</g, "\\u003c") }} />
      <header className="border-b border-[#d8e0df] bg-[#faf8f4]">
        <div className={shell + " flex flex-wrap items-center justify-between gap-x-3 py-2"}>
          <Link href="/" className="inline-flex min-h-11 items-center text-lg font-extrabold text-[#142e42]">WeKnow English</Link>
          <nav aria-label="Điều hướng chính" className="flex flex-wrap gap-x-4">
            <Link href="/parents" hrefLang="en" lang="en" className={secondary}>English</Link>
            <Link href="/parent/login" className={secondary}>Phụ huynh đăng nhập</Link>
          </nav>
        </div>
      </header>
      <main>
        <section aria-labelledby="family-heading" className={shell + " grid items-center gap-4 py-5 sm:gap-6 sm:py-12 lg:grid-cols-[minmax(0,.85fr)_minmax(0,1.15fr)] lg:gap-12"}>
          <div className="min-w-0">
            <p className="text-xs font-bold tracking-wider text-[#205b78] uppercase">Dành cho phụ huynh</p>
            <h1 id="family-heading" className="mt-2 font-serif text-[clamp(2rem,4.6vw,4.125rem)] leading-[1.12] font-bold tracking-tight text-[#142e42]">Lớp tiếng Anh online cho trẻ em</h1>
            <p className="mt-3 max-w-[46ch] text-base leading-relaxed text-[#385367] sm:mt-4 sm:text-lg">Giúp con tự tin giao tiếp tiếng Anh qua các hoạt động nói, học cùng giáo viên và từng bước luyện tập phù hợp. Gia đình cũng có thể sử dụng các hoạt động tiếng Anh miễn phí để con tự luyện tại nhà.</p>
            <div className="mt-4 flex flex-col items-start sm:mt-7 sm:gap-1">
              <AdultContactForm purpose="parent_classes" placement="families" locale="vi" prominent />
              <TrackedMarketingLink href="/parents/teachers" event="audience_parent_click" eventProps={{ cta: "find_teacher" }} className={secondary}>Tìm hiểu giáo viên và buổi học thử (tiếng Anh) <ArrowRight size={16} aria-hidden="true" /></TrackedMarketingLink>
              <TrackedMarketingLink href="/parent/login" event="audience_parent_click" eventProps={{ cta: "create_account" }} className={secondary}>Tạo tài khoản phụ huynh (chọn VI khi đăng nhập)</TrackedMarketingLink>
            </div>
            <p className="mt-2 text-sm leading-relaxed text-[#526876]">Không cần tài khoản để gửi câu hỏi hoặc xem danh sách giáo viên. Khi có lịch học thử phù hợp, phụ huynh có thể gửi yêu cầu trước khi con có tài khoản học sinh.</p>
          </div>
          <figure className="min-w-0 rounded-2xl border border-[#d4dedd] bg-white p-2 sm:p-3">
            <div className="relative aspect-video overflow-hidden rounded-xl bg-[#e7eceb] sm:aspect-[16/10]">
              <picture className="absolute inset-0 block">
                <source media="(max-width: 639px)" srcSet="/brand/product-tour/family-mobile.webp" />
                <Image src="/brand/product-tour/family.webp" alt="Hình minh họa học sinh đeo tai nghe, học trên máy tính tại nhà với phụ huynh ở bên cạnh." fill unoptimized loading="eager" fetchPriority="high" className="object-cover" />
              </picture>
            </div>
            <figcaption className="px-1 pt-2 text-xs font-medium text-[#526876]">Hình minh họa việc học tại nhà, tạo bằng AI</figcaption>
          </figure>
        </section>
        <section aria-label="Lựa chọn dành cho gia đình" className={shell + " grid gap-3 py-3 sm:grid-cols-2"}>
          <article className="flex items-start gap-3 rounded-xl border border-[#d8e0df] bg-white p-4 sm:p-5">
            <span className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-[#e6eff2] text-[#2e6a83]"><BookOpen size={25} aria-hidden="true" /></span>
            <div className="min-w-0"><h2 className="font-serif text-xl font-bold">Học sinh</h2><p className="mt-1 text-sm leading-relaxed text-[#526876]">Luyện tiếng Anh, làm bài tập giáo viên giao và sử dụng không gian học tập của mình.</p><Link href="/students" className={secondary}>Bắt đầu học (tiếng Anh) <ArrowRight size={16} aria-hidden="true" /></Link></div>
          </article>
          <article className="flex items-start gap-3 rounded-xl border border-[#d8e0df] bg-white p-4 sm:p-5">
            <span className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-[#e9ede3] text-[#4a7053]"><House size={25} aria-hidden="true" /></span>
            <div className="min-w-0"><h2 className="font-serif text-xl font-bold">Phụ huynh</h2><p className="mt-1 text-sm leading-relaxed text-[#526876]">Tìm hiểu lựa chọn học tập và theo dõi cập nhật của lớp khi tài khoản của con đã được kết nối.</p><Link href="/parent/login" className={secondary}>Đăng nhập cổng phụ huynh <ArrowRight size={16} aria-hidden="true" /></Link></div>
          </article>
        </section>
        <section aria-labelledby="how-it-works" className={shell + " pt-5 pb-7"}>
          <h2 id="how-it-works" className="font-serif text-xl font-bold sm:text-2xl">Cách bắt đầu</h2>
          <ol className="mt-3 grid gap-2 sm:grid-cols-3 sm:gap-4">
            {[
              { title: "Tìm hiểu giáo viên", body: "Xem danh sách giáo viên hoặc gửi câu hỏi về mục tiêu học tiếng Anh của con." },
              { title: "Yêu cầu học thử", body: "Nếu có lịch trống, đăng nhập bằng tài khoản phụ huynh và gửi yêu cầu." },
              { title: "Trao đổi và lên kế hoạch", body: "Chờ giáo viên xác nhận lịch. Cùng trao đổi về bước học tập phù hợp tiếp theo." },
            ].map((step, index) => (
              <li key={step.title} className="flex items-start gap-2 border-b border-[#d8e0df] py-2 sm:border-0">
                <span aria-hidden="true" className="flex size-7 shrink-0 items-center justify-center rounded-full bg-[#e6eff2] text-sm font-bold text-[#205b78]">{index + 1}</span>
                <div><h3 className="text-sm font-bold">{step.title}</h3><p className="mt-1 text-sm leading-snug text-[#526876]">{step.body}</p></div>
              </li>
            ))}
          </ol>
          <div className="mt-5 rounded-xl border border-[#d8e0df] bg-white p-4">
            <h2 className="font-serif text-xl font-bold">Cùng con luyện tiếng Anh tại nhà</h2>
            <p className="mt-1 text-sm leading-relaxed text-[#526876]">Chọn một hoạt động ngắn mỗi ngày. Hỏi con về những việc làm vào buổi sáng, cùng đọc truyện ngắn hoặc luyện đặt câu hỏi với There is / There are. Các bài luyện dưới đây bằng tiếng Anh.</p>
            <div className="flex flex-wrap gap-x-5">
              <Link href="/english-learning-for-kids-at-home" hrefLang="en" className={secondary}>Hướng dẫn học tại nhà</Link>
              <Link href="/easy-readers/the-new-student" hrefLang="en" className={secondary}>Bài đọc A1: The New Student</Link>
              <Link href="/resources/daily-routines/morning-routines" hrefLang="en" className={secondary}>Bài luyện thói quen buổi sáng</Link>
              <Link href="/grammar/there-is-there-are-questions-a1" hrefLang="en" className={secondary}>Luyện đặt câu hỏi tiếng Anh</Link>
            </div>
          </div>
          <details className="mt-3 border-t border-[#d8e0df] py-2">
            <summary className="min-h-11 cursor-pointer py-2 text-sm font-bold text-[#36566a]">Con đã tham gia một lớp học?</summary>
            <p className="text-sm leading-relaxed text-[#526876]">Nếu giáo viên mời bạn qua email, hãy đăng nhập bằng đúng địa chỉ đó và mở liên kết lời mời để kết nối với tài khoản của con.</p>
            <Link href="/parent/login" className={secondary}>Đăng nhập cổng phụ huynh</Link>
          </details>
        </section>
      </main>
      <footer className="border-t border-[#d8e0df] bg-[#faf8f4]">
        <nav aria-label="Thông tin về WeKnow English" className={shell + " flex flex-wrap gap-x-5 py-3"}>
          <Link href="/" className={secondary}>Trang chủ (tiếng Anh)</Link>
          <Link href="/contact" className={secondary}>Liên hệ</Link>
          <Link href="/privacy" className={secondary}>Chính sách bảo mật (tiếng Anh)</Link>
          <Link href="/terms" className={secondary}>Điều khoản (tiếng Anh)</Link>
          <Link href="/child-safety" className={secondary}>An toàn trẻ em (tiếng Anh)</Link>
          <Link href="/parents" hrefLang="en" lang="en" className={secondary}>English</Link>
        </nav>
      </footer>
    </div>
  );
}
