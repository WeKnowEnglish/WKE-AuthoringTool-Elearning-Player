import { BrandLockup } from "@/components/landing/BrandMark";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, BookOpen, Menu, MessageCircle, UserRound } from "lucide-react";
import { TrackedMarketingLink } from "@/components/landing/HomepageAnalytics";
import { AnalyticsPreferences } from "@/components/marketing/TeacherAnalytics";
import { FamilyClassFinder } from "./FamilyClassFinder";
import { buildBreadcrumbJsonLd } from "@/lib/seo/json-ld";

type Locale = "en" | "vi";
const shell = "mx-auto max-w-[1320px] px-4 sm:px-8";
const link = "inline-flex min-h-11 items-center gap-1 rounded-md text-sm font-semibold text-[#245e7b] underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#236580]";
const compactLink = "inline-flex min-h-11 items-center rounded-md px-2 text-xs font-bold text-[#385367] hover:text-[#205b78] focus-visible:outline-2 focus-visible:outline-[#236580] sm:text-sm";

const localeCopy = {
  en: {
    parents: "For parents", teachers: "For teachers", resources: "Resources", login: "Parent account",
    navigation: "Main navigation",
    heading: "Online English classes for kids.",
    subtitle: "Personal learning. Real conversation. More confidence.",
    quoteIntro: "Choose the class format and lesson length that work for your child.",
    placeholder: "Profile coming soon",
    placeholderLong: "Teacher profile coming soon",
    roster: "Meet our teachers",
    teacherNote: "Our teaching team brings classroom experience and educational qualifications to online English lessons for children, with a focus on confident, practical communication.",
    brady: "Brady Myers", thao: "Ms. Thao",
    bradyDescription: "M.Ed. · Teacher and curriculum designer",
    thaoDescription: "English teacher",
    comingDescription: "A new profile will be added here.",
    demoAlt: "Illustrative WeKnow English classroom interface showing an English speaking activity and an interactive whiteboard.",
    demoCaption: "Classroom demo with AI-generated participants, not an actual lesson recording.",
    optionsHeading: "How to get started",
    steps: [
      ["Find your fit", "Choose a class and discuss your child’s needs with us."],
      ["Explore trial options", "Browse listed teachers. If a time is available, sign in with a parent account to request a trial. Your child does not need a student account."],
      ["Learn live, practise at home", "After your teacher confirms the class, lessons and assigned activities support continued learning."],
    ],
    directory: "Explore teachers and trial options",
    linked: "Already in a class?",
    invitation: "If your child’s teacher invited you by email, sign in with that exact address and open the invitation link to connect to your child’s account.",
    learning: "Start learning",
    homePractice: "Try a little English at home",
    homePracticeIntro: "Choose one short activity together. Ask your child to talk about their morning, read a short story, or ask a question using There is / There are. Children can also use their own learning space and assigned activities when enrolled.",
    activities: ["Home English routine", "A1 reading: The New Student", "Morning routines practice", "Ask questions in English"],
    footer: ["Home", "Contact", "Privacy", "Terms", "Child safety"],

  },
  vi: {
    parents: "Phụ huynh", teachers: "Giáo viên", resources: "Tài liệu", login: "Tài khoản phụ huynh",
    navigation: "Điều hướng chính",
    heading: "Lớp tiếng Anh online cho trẻ em",
    subtitle: "Học theo nhu cầu. Giao tiếp thực tế. Tự tin hơn mỗi ngày.",
    quoteIntro: "Chọn hình thức và thời lượng học phù hợp với con.",
    placeholder: "Sắp có hồ sơ",
    placeholderLong: "Sắp có hồ sơ giáo viên mới",
    roster: "Gặp gỡ các giáo viên",
    teacherNote: "Đội ngũ giáo viên có chuyên môn sư phạm và kinh nghiệm giảng dạy, giúp trẻ học tiếng Anh trực tuyến, giao tiếp thực tế và tự tin hơn.",
    brady: "Brady Myers", thao: "Ms. Thao",
    bradyDescription: "Thạc sĩ Giáo dục · Giáo viên và thiết kế chương trình học",
    thaoDescription: "Giáo viên tiếng Anh",
    comingDescription: "Hồ sơ mới sẽ được bổ sung tại đây.",
    demoAlt: "Hình minh họa lớp học WeKnow English với hoạt động luyện nói và bảng tương tác.",
    demoCaption: "Minh họa lớp học với người tham gia được tạo bằng AI, không phải buổi học thực tế.",
    optionsHeading: "Cách bắt đầu",
    steps: [
      ["Chọn lớp phù hợp", "Chọn hình thức học và trao đổi với chúng tôi về nhu cầu của con."],
      ["Tìm hiểu buổi học thử", "Xem danh sách giáo viên. Nếu có lịch trống, đăng nhập bằng tài khoản phụ huynh để gửi yêu cầu. Con chưa cần tài khoản học sinh."],
      ["Học trực tiếp online, luyện tập tại nhà", "Sau khi giáo viên xác nhận lớp, các buổi học và bài tập giúp con tiếp tục tiến bộ."],
    ],
    directory: "Tìm hiểu giáo viên và buổi học thử (tiếng Anh)",
    linked: "Con đã tham gia một lớp học?",
    invitation: "Nếu giáo viên mời bạn qua email, hãy đăng nhập bằng đúng địa chỉ đó và mở liên kết lời mời để kết nối với tài khoản của con.",
    learning: "Bắt đầu học (tiếng Anh)",
    homePractice: "Cùng con luyện tiếng Anh tại nhà",
    homePracticeIntro: "Chọn một hoạt động ngắn mỗi ngày. Hỏi con về những việc làm buổi sáng, cùng đọc truyện ngắn hoặc luyện đặt câu hỏi với There is / There are. Học sinh đã tham gia lớp có thể sử dụng không gian học tập riêng và bài tập giáo viên giao. Các bài luyện dưới đây bằng tiếng Anh.",
    activities: ["Hướng dẫn học tại nhà", "Bài đọc A1: The New Student", "Bài luyện thói quen buổi sáng", "Luyện đặt câu hỏi tiếng Anh"],
    footer: ["Trang chủ (tiếng Anh)", "Liên hệ", "Chính sách bảo mật (tiếng Anh)", "Điều khoản (tiếng Anh)", "An toàn trẻ em (tiếng Anh)"],

  },
} as const;

const activityPaths = ["/english-learning-for-kids-at-home", "/easy-readers/the-new-student", "/resources/daily-routines/morning-routines", "/grammar/there-is-there-are-questions-a1"];
const footerPaths = ["/", "/contact", "/privacy", "/terms", "/child-safety"];
const stepIcons = [MessageCircle, UserRound, BookOpen];

function LanguageLinks({ locale }: { locale: Locale }) {
  return <nav aria-label={locale === "vi" ? "Ngôn ngữ" : "Language"} className="flex shrink-0 items-center gap-0.5 text-xs font-bold">
    <Link href="/parents" hrefLang="en" lang="en" aria-current={locale === "en" ? "page" : undefined} aria-label="English" className={`${compactLink} ${locale === "en" ? "bg-[#e4ebed] text-[#142e42]" : ""}`}>EN</Link>
    <span aria-hidden="true">/</span>
    <Link href="/vi/parents" hrefLang="vi" lang="vi" aria-current={locale === "vi" ? "page" : undefined} aria-label="Tiếng Việt" className={`${compactLink} ${locale === "vi" ? "bg-[#e4ebed] text-[#142e42]" : ""}`}>VI</Link>
  </nav>;
}

function Portrait({ name, file, className, priority = false }: { name: string; file: string; className: string; priority?: boolean }) {
  return <div className={"relative overflow-hidden bg-[#e2e8e6] " + className}>
    <Image src={file} alt={name} fill unoptimized loading={priority ? "eager" : "lazy"} fetchPriority={priority ? "high" : "auto"} sizes="(max-width: 639px) 50vw, 22vw" className="object-cover object-[50%_12%]" />
  </div>;
}

function Placeholder({ name, className }: { name: string; className: string }) {
  return <div className={"flex flex-col items-center justify-center gap-1 bg-[#e6ebe5] px-2 text-center text-xs leading-tight font-bold text-[#406052] " + className}>
    <UserRound className="size-[35%] max-h-14 max-w-14" strokeWidth={1.5} aria-hidden="true" />
    <span>{name}</span>
  </div>;
}

export function FamilyLanding({ locale }: { locale: Locale }) {
  const t = localeCopy[locale];
  const vi = locale === "vi";
  const breadcrumbs = buildBreadcrumbJsonLd([{ name: "WeKnow English", path: "/" }, { name: t.parents, path: vi ? "/vi/parents" : "/parents" }]);
  return (
    <div lang={locale} className="min-h-dvh bg-[#faf8f4] text-[#142e42]">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbs).replace(/</g, "\\u003c") }} />
      <header className="border-b border-[#dcded8] bg-[#faf8f4]">
        <div className={shell + " flex min-h-14 flex-wrap items-center justify-between gap-x-2 py-1 sm:min-h-16"}>
          <Link href="/" aria-label="WeKnow English" className="inline-flex min-h-11 items-center gap-1.5 rounded-md font-extrabold tracking-tight text-[#142e42] focus-visible:outline-2 focus-visible:outline-[#236580] sm:gap-2">
            <BrandLockup compact className="min-[375px]:hidden" markClassName="h-8 w-12 shrink-0" /><BrandLockup className="hidden min-[375px]:inline-flex text-sm sm:text-lg" markClassName="h-8 w-12 shrink-0" />
          </Link>
          <nav aria-label={t.navigation} className="hidden flex-1 justify-center gap-x-3 lg:flex">
            <Link href={vi ? "/vi/parents" : "/parents"} aria-current="page" className={compactLink + " border-b-2 border-[#286582] text-[#142e42]"}>{t.parents}</Link>
            <Link href="/english-teaching-platform" className={compactLink}>{t.teachers}</Link>
            <Link href="/resources" className={compactLink}>{t.resources}</Link>
            <TrackedMarketingLink href="/parent/login" event="audience_parent_click" eventProps={{ cta: "create_account" }} className={compactLink}>{t.login}</TrackedMarketingLink>
          </nav>
          <div className="flex items-center gap-1">
            <LanguageLinks locale={locale} />
            <details className="relative lg:hidden">
              <summary aria-label={t.navigation} className="flex min-h-11 min-w-11 cursor-pointer list-none items-center justify-center rounded-md hover:bg-[#e9edeb] focus-visible:outline-2 focus-visible:outline-[#236580]"><Menu size={23} aria-hidden="true" /></summary>
              <nav aria-label={t.navigation} className="absolute right-0 z-50 grid w-52 rounded-xl border border-[#d8e0df] bg-white p-2 shadow-lg">
                <Link href="/english-teaching-platform" className={compactLink}>{t.teachers}</Link><Link href="/resources" className={compactLink}>{t.resources}</Link><TrackedMarketingLink href="/parent/login" event="audience_parent_click" eventProps={{ cta: "create_account" }} className={compactLink}>{t.login}</TrackedMarketingLink>
              </nav>
            </details>
          </div>
        </div>
      </header>
      <main>
        <section className="bg-[#f1ece5]" aria-labelledby="family-heading">
          <div className={shell + " py-4 sm:py-9 lg:py-10"}>
            <div className="mb-4 text-center sm:mb-7">
              <h1 id="family-heading" className={`mx-auto text-[clamp(2rem,4.1vw,3.8rem)] leading-[1.08] font-bold tracking-tight text-[#142e42] ${vi ? "font-sans font-extrabold" : "font-serif"}`}>{t.heading}</h1>
              <p className="mx-auto mt-2 max-w-[65ch] text-base font-medium text-[#385367] sm:text-lg">{t.subtitle}</p>
              <p className="mx-auto mt-1 hidden max-w-[65ch] text-sm text-[#526876] sm:block sm:text-base">{t.quoteIntro}</p>
            </div>
            <FamilyClassFinder locale={locale} />
          </div>
        </section>
        <section aria-labelledby="meet-teachers" className={shell + " grid gap-5 py-7 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,.85fr)] lg:gap-8 lg:py-9"}>
          <div className="min-w-0">
            <h2 id="meet-teachers" className={`${vi ? "font-sans font-extrabold" : "font-serif"} text-2xl font-bold sm:text-3xl`}>{t.roster}</h2>
            <div className="mt-4 grid grid-cols-3 gap-2 sm:gap-3">
              {[
                { name: t.brady, file: "/brand/family-team/brady.webp", description: t.bradyDescription },
                { name: t.thao, file: "/brand/family-team/ms-thao.webp", description: t.thaoDescription },
                { name: t.placeholderLong, file: null, description: t.comingDescription },
              ].map(profile => (
                <article key={profile.name} className="min-w-0 overflow-hidden rounded-xl border border-[#e0e2dd] bg-[#f3f0ea]">
                  {profile.file ? <Portrait name={profile.name} file={profile.file} className="aspect-[4/3]" /> : <Placeholder name={t.placeholder} className="aspect-[4/3]" />}
                  <div className="p-2 sm:p-3"><h3 className="text-xs font-bold leading-snug sm:text-sm">{profile.name}</h3><p className="mt-1 text-[11px] leading-snug text-[#526876] sm:text-xs">{profile.description}</p></div>
                </article>
              ))}
            </div>
            <p className="mt-3 text-xs leading-relaxed text-[#526876]">{t.teacherNote}</p>
          </div>
          <div className="min-w-0 border-[#dcded8] lg:border-l lg:pl-6">
            <figure>
              <div className="relative aspect-video overflow-hidden rounded-xl border border-[#dcded8] bg-[#e6ece9]"><Image src="/brand/product-tour/classroom.webp" alt={t.demoAlt} fill unoptimized loading="lazy" sizes="(max-width: 1023px) 100vw, 40vw" className="object-cover" /></div>
              <figcaption className="mt-1 text-xs leading-relaxed text-[#526876]">{t.demoCaption}</figcaption>
            </figure>
          </div>
        </section>
        <section aria-labelledby="how-it-works" className={shell + " pb-6"}>
          <div className="rounded-2xl border border-[#d8e0df] bg-white p-4 sm:p-6">
            <h2 id="how-it-works" className={`${vi ? "font-sans font-extrabold" : "font-serif"} text-xl font-bold sm:text-2xl`}>{t.optionsHeading}</h2>
            <ol className="mt-3 grid gap-3 sm:grid-cols-3 sm:gap-5">
              {t.steps.map(([title, body], index) => { const Icon = stepIcons[index]; return <li key={title} className="flex items-start gap-3"><span aria-hidden="true" className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-[#e6eff2] text-[#205b78]"><Icon size={23} strokeWidth={1.8}/></span><div><h3 className="text-sm font-bold">{title}</h3><p className="mt-1 text-sm leading-relaxed text-[#526876]">{body}</p></div></li>; })}
            </ol>
            <div className="mt-3 flex flex-wrap gap-x-5">
              <TrackedMarketingLink href="/parents/teachers" event="audience_parent_click" eventProps={{ cta: "find_teacher" }} className={link}>{t.directory}<ArrowRight size={16} aria-hidden="true" /></TrackedMarketingLink>
            </div>
            <div className="mt-3 border-t border-[#d8e0df] pt-3">
              <p className="text-xs leading-relaxed text-[#526876]"><strong>{t.linked}</strong> {t.invitation}</p>
            </div>
          </div>
        </section>
        <section aria-labelledby="home-practice" className={shell + " pb-6"}>
          <div className="rounded-2xl border border-[#d8e0df] bg-white p-4 sm:p-6">
            <h2 id="home-practice" className={`${vi ? "font-sans font-extrabold" : "font-serif"} text-xl font-bold sm:text-2xl`}>{t.homePractice}</h2>
            <p className="mt-2 text-sm leading-relaxed text-[#526876]">{t.homePracticeIntro}</p>
            <div className="flex flex-wrap gap-x-5">{activityPaths.map((href, index) => <Link key={href} href={href} hrefLang="en" className={link}>{t.activities[index]}<ArrowRight size={15} aria-hidden="true" /></Link>)}</div>
            <TrackedMarketingLink href="/students" event="audience_student_click" eventProps={{ cta: "families_student", userRole: "student" }} className={link}>{t.learning}<ArrowRight size={15} aria-hidden="true" /></TrackedMarketingLink>
          </div>
        </section>
      </main>
      <footer className="border-t border-[#dcded8]">
        <div className={shell + " flex flex-wrap items-center gap-x-5 py-3"}>
          {footerPaths.map((href, index) => <Link key={href} href={href} className={link}>{t.footer[index]}</Link>)}
          {!vi && <AnalyticsPreferences light />}
        </div>
      </footer>
    </div>
  );
}
