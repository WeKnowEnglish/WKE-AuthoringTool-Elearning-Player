import Image from "next/image";
import Link from "next/link";
import { ArrowRight, BookOpen, Menu, MessageCircle, Sprout, UserRound } from "lucide-react";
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
    parents: "For parents", teachers: "For teachers", resources: "Resources", login: "Parent sign in", student: "Student sign in",
    navigation: "Main navigation",
    heading: "Online English classes for kids.",
    subtitle: "Personal learning. Real conversation. More confidence.",
    badge: "Ask about small-group or individual support",
    placeholder: "Profile coming soon",
    placeholderLong: "Teacher profile coming soon",
    roster: "Meet our teachers",
    teacherNote: "Teacher profiles introduce our team; ask about current lesson options and availability.",
    brady: "Brady Myers", thao: "Ms. Thao",
    bradyDescription: "M.Ed. · Teacher and curriculum designer",
    thaoDescription: "English teacher",
    comingDescription: "A new profile will be added here.",
    practice: ["Talk", "Practice", "Grow"],
    demoAlt: "Illustrative WeKnow English classroom interface showing an English speaking activity and an interactive whiteboard.",
    demoCaption: "Classroom demo with AI-generated participants, not an actual lesson recording.",
    optionsHeading: "How to get started",
    steps: [
      ["Ask about classes", "You can send a one-time adult inquiry without creating an account."],
      ["Explore trial options", "Browse listed teachers. If a time is available, sign in with a parent account to request a trial. Your child does not need a student account."],
      ["Meet and plan", "Wait for the teacher’s confirmation and discuss a suitable next learning step."],
    ],
    directory: "Explore teachers and trial options",
    create: "Create a parent account",
    linked: "Already in a class?",
    invitation: "If your child’s teacher invited you by email, sign in with that exact address and open the invitation link to connect to your child’s account.",
    portal: "Parent portal sign in",
    learning: "Start learning",
    homePractice: "Try a little English at home",
    homePracticeIntro: "Choose one short activity together. Ask your child to talk about their morning, read a short story, or ask a question using There is / There are. Children can also use their own learning space and assigned activities when enrolled.",
    activities: ["Home English routine", "A1 reading: The New Student", "Morning routines practice", "Ask questions in English"],
    footer: ["Home", "Contact", "Privacy", "Terms", "Child safety"],
    cta: "Find a class",
    faq: "Questions from families",
    questions: [
      ["Do I need an account to ask about English classes?", "No. An adult parent or guardian can request a one-time reply about learning options using their email address and consent."],
      ["Can I request a trial before my child has a student account?", "Yes, if a teacher has an available time. Request it through a parent account and wait for confirmation."],
      ["What can my child practise at home?", "Explore free English activities, short readers and daily speaking routines. Choose a manageable activity and repeat it together."],
    ],
  },
  vi: {
    parents: "Phụ huynh", teachers: "Giáo viên", resources: "Tài liệu", login: "Phụ huynh đăng nhập", student: "Học sinh đăng nhập",
    navigation: "Điều hướng chính",
    heading: "Lớp tiếng Anh online cho trẻ em",
    subtitle: "Học theo nhu cầu. Giao tiếp thực tế. Tự tin hơn mỗi ngày.",
    badge: "Tìm hiểu lớp nhóm nhỏ hoặc hỗ trợ cá nhân",
    placeholder: "Sắp có hồ sơ",
    placeholderLong: "Sắp có hồ sơ giáo viên mới",
    roster: "Gặp gỡ các giáo viên",
    teacherNote: "Hồ sơ giới thiệu đội ngũ của chúng tôi. Vui lòng hỏi về hình thức học và lịch hiện có.",
    brady: "Brady Myers", thao: "Ms. Thao",
    bradyDescription: "Thạc sĩ Giáo dục · Giáo viên và thiết kế chương trình học",
    thaoDescription: "Giáo viên tiếng Anh",
    comingDescription: "Hồ sơ mới sẽ được bổ sung tại đây.",
    practice: ["Giao tiếp", "Luyện tập", "Tiến bộ"],
    demoAlt: "Hình minh họa lớp học WeKnow English với hoạt động luyện nói và bảng tương tác.",
    demoCaption: "Minh họa lớp học với người tham gia được tạo bằng AI, không phải buổi học thực tế.",
    optionsHeading: "Cách bắt đầu",
    steps: [
      ["Hỏi về lớp học", "Phụ huynh có thể gửi yêu cầu nhận một lần phản hồi mà không cần tạo tài khoản."],
      ["Tìm hiểu buổi học thử", "Xem danh sách giáo viên. Nếu có lịch trống, đăng nhập bằng tài khoản phụ huynh để gửi yêu cầu. Con chưa cần tài khoản học sinh."],
      ["Trao đổi và lên kế hoạch", "Chờ giáo viên xác nhận lịch. Cùng trao đổi về bước học tập phù hợp tiếp theo."],
    ],
    directory: "Tìm hiểu giáo viên và buổi học thử (tiếng Anh)",
    create: "Tạo tài khoản phụ huynh (chọn VI khi đăng nhập)",
    linked: "Con đã tham gia một lớp học?",
    invitation: "Nếu giáo viên mời bạn qua email, hãy đăng nhập bằng đúng địa chỉ đó và mở liên kết lời mời để kết nối với tài khoản của con.",
    portal: "Đăng nhập cổng phụ huynh",
    learning: "Bắt đầu học (tiếng Anh)",
    homePractice: "Cùng con luyện tiếng Anh tại nhà",
    homePracticeIntro: "Chọn một hoạt động ngắn mỗi ngày. Hỏi con về những việc làm buổi sáng, cùng đọc truyện ngắn hoặc luyện đặt câu hỏi với There is / There are. Học sinh đã tham gia lớp có thể sử dụng không gian học tập riêng và bài tập giáo viên giao. Các bài luyện dưới đây bằng tiếng Anh.",
    activities: ["Hướng dẫn học tại nhà", "Bài đọc A1: The New Student", "Bài luyện thói quen buổi sáng", "Luyện đặt câu hỏi tiếng Anh"],
    footer: ["Trang chủ (tiếng Anh)", "Liên hệ", "Chính sách bảo mật (tiếng Anh)", "Điều khoản (tiếng Anh)", "An toàn trẻ em (tiếng Anh)"],
    cta: "Tìm lớp học",
    faq: "Câu hỏi của phụ huynh",
    questions: [
      ["Tôi có cần tài khoản để hỏi về lớp tiếng Anh không?", "Không. Cha mẹ hoặc người giám hộ đủ 18 tuổi có thể gửi email và đồng ý nhận một lần phản hồi về lựa chọn học tập."],
      ["Tôi có thể yêu cầu học thử khi con chưa có tài khoản không?", "Có, nếu giáo viên có lịch trống. Gửi yêu cầu qua tài khoản phụ huynh và chờ xác nhận."],
      ["Con có thể luyện tập gì tại nhà?", "Hãy thử những hoạt động tiếng Anh miễn phí, bài đọc ngắn và luyện nói về thói quen hằng ngày. Chọn một hoạt động vừa sức và cùng con lặp lại."],
    ],
  },
} as const;

const activityPaths = ["/english-learning-for-kids-at-home", "/easy-readers/the-new-student", "/resources/daily-routines/morning-routines", "/grammar/there-is-there-are-questions-a1"];
const footerPaths = ["/", "/contact", "/privacy", "/terms", "/child-safety"];
const practiceIcons = [MessageCircle, BookOpen, Sprout];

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
    <div lang={locale} className="min-h-dvh bg-[#faf8f4] text-[#142e42] pb-20 lg:pb-0">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbs).replace(/</g, "\\u003c") }} />
      <header className="border-b border-[#dcded8] bg-[#faf8f4]">
        <div className={shell + " flex min-h-14 flex-wrap items-center justify-between gap-x-2 py-1 sm:min-h-16"}>
          <Link href="/" aria-label="WeKnow English" className="inline-flex min-h-11 items-center gap-1.5 rounded-md font-extrabold tracking-tight text-[#142e42] focus-visible:outline-2 focus-visible:outline-[#236580] sm:gap-2">
            <span aria-hidden="true" className="flex gap-0.5"><span className="size-2.5 rounded-full bg-[#eeaa72]" /><span className="size-2.5 rounded-full bg-[#7cabb3]" /><span className="size-2.5 rounded-full bg-[#9ab78c]" /></span>
            <span className="text-lg sm:text-xl">WKE</span><span className="hidden border-l border-[#c9d1cd] pl-2 text-[10px] font-semibold min-[375px]:block sm:text-xs">WeKnow English</span>
          </Link>
          <nav aria-label={t.navigation} className="hidden flex-1 justify-center gap-x-3 lg:flex">
            <Link href={vi ? "/vi/parents" : "/parents"} aria-current="page" className={compactLink + " border-b-2 border-[#286582] text-[#142e42]"}>{t.parents}</Link>
            <Link href="/english-teaching-platform" className={compactLink}>{t.teachers}</Link>
            <Link href="/resources" className={compactLink}>{t.resources}</Link>
            <Link href="/parent/login" className={compactLink}>{t.login}</Link>
          </nav>
          <div className="flex items-center gap-1">
            <LanguageLinks locale={locale} />
            <details className="relative lg:hidden">
              <summary aria-label={t.navigation} className="flex min-h-11 min-w-11 cursor-pointer list-none items-center justify-center rounded-md hover:bg-[#e9edeb] focus-visible:outline-2 focus-visible:outline-[#236580]"><Menu size={23} aria-hidden="true" /></summary>
              <nav aria-label={t.navigation} className="absolute right-0 z-50 grid w-52 rounded-xl border border-[#d8e0df] bg-white p-2 shadow-lg">
                <Link href="/english-teaching-platform" className={compactLink}>{t.teachers}</Link><Link href="/resources" className={compactLink}>{t.resources}</Link><Link href="/parent/login" className={compactLink}>{t.login}</Link><Link href="/students" className={compactLink}>{t.student}</Link>
              </nav>
            </details>
          </div>
        </div>
      </header>
      <main>
        <section className="bg-[#f1ece5]" aria-labelledby="family-heading">
          <div className={shell + " grid items-center gap-4 py-5 sm:gap-6 sm:py-8 lg:grid-cols-[minmax(0,.8fr)_minmax(0,.9fr)_minmax(0,1fr)] lg:gap-5 lg:py-10 xl:gap-8"}>
            <div className="min-w-0">
              <h1 id="family-heading" className={`max-w-[19ch] text-[clamp(2rem,4.1vw,3.8rem)] leading-[1.08] font-bold tracking-tight text-[#142e42] lg:text-[clamp(2rem,3.1vw,2.85rem)] ${vi ? "font-sans font-extrabold" : "font-serif"}`}>{t.heading}</h1>
              <p className="mt-2 max-w-[32ch] text-[clamp(1rem,1.65vw,1.3rem)] leading-snug font-medium text-[#385367] sm:mt-3">{t.subtitle}</p>
              <p className="mt-3 inline-flex rounded-full bg-[#dce7d1] px-3 py-1.5 text-xs leading-snug font-semibold text-[#314c31] sm:text-sm">{t.badge}</p>
            </div>
            <figure className="grid h-[clamp(11rem,47vw,19rem)] min-w-0 grid-cols-[1.55fr_1fr] grid-rows-2 gap-2 lg:h-[clamp(17rem,30vw,22rem)]">
              <Portrait name={t.brady} file="/brand/family-team/brady.webp" className="row-span-2 rounded-2xl" priority />
              <Portrait name={t.thao} file="/brand/family-team/ms-thao.webp" className="rounded-xl" priority />
              <Placeholder name={t.placeholder} className="rounded-xl" />
            </figure>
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
            <div className="grid grid-cols-3 gap-2 sm:gap-3">
              {t.practice.map((label, index) => {
                const Icon = practiceIcons[index];
                return <div key={label} className={`flex min-h-20 flex-col items-center justify-center gap-1 rounded-xl px-2 py-3 font-bold ${index === 1 ? "bg-[#dce9ee] text-[#286582]" : "bg-[#e4ebdf] text-[#416b4a]"}`}><Icon size={28} strokeWidth={1.7} aria-hidden="true" /><span className="text-xs sm:text-base">{label}</span></div>;
              })}
            </div>
            <figure className="mt-3">
              <div className="relative aspect-video overflow-hidden rounded-xl border border-[#dcded8] bg-[#e6ece9]"><Image src="/brand/product-tour/classroom.webp" alt={t.demoAlt} fill unoptimized loading="lazy" sizes="(max-width: 1023px) 100vw, 40vw" className="object-cover" /></div>
              <figcaption className="mt-1 text-xs leading-relaxed text-[#526876]">{t.demoCaption}</figcaption>
            </figure>
          </div>
        </section>
        <section aria-labelledby="how-it-works" className={shell + " pb-6"}>
          <div className="rounded-2xl border border-[#d8e0df] bg-white p-4 sm:p-6">
            <h2 id="how-it-works" className={`${vi ? "font-sans font-extrabold" : "font-serif"} text-xl font-bold sm:text-2xl`}>{t.optionsHeading}</h2>
            <ol className="mt-3 grid gap-3 sm:grid-cols-3 sm:gap-5">
              {t.steps.map(([title, body], index) => <li key={title} className="flex items-start gap-2"><span aria-hidden="true" className="flex size-7 shrink-0 items-center justify-center rounded-full bg-[#e6eff2] text-sm font-bold text-[#205b78]">{index + 1}</span><div><h3 className="text-sm font-bold">{title}</h3><p className="mt-1 text-sm leading-relaxed text-[#526876]">{body}</p></div></li>)}
            </ol>
            <div className="mt-3 flex flex-wrap gap-x-5">
              <TrackedMarketingLink href="/parents/teachers" event="audience_parent_click" eventProps={{ cta: "find_teacher" }} className={link}>{t.directory}<ArrowRight size={16} aria-hidden="true" /></TrackedMarketingLink>
              <TrackedMarketingLink href="/parent/login" event="audience_parent_click" eventProps={{ cta: "create_account" }} className={link}>{t.create}</TrackedMarketingLink>
              <Link href="/parent/login" className={link}>{t.portal}</Link>
            </div>
            <details className="mt-2 border-t border-[#d8e0df] py-2">
              <summary className="min-h-11 cursor-pointer rounded-md py-2 text-sm font-bold text-[#36566a] focus-visible:outline-2 focus-visible:outline-[#236580]">{t.linked}</summary>
              <p className="text-sm leading-relaxed text-[#526876]">{t.invitation}</p>
            </details>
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
        <section aria-labelledby="family-faq" className={shell + " pb-7"}>
          <h2 id="family-faq" className={`${vi ? "font-sans font-extrabold" : "font-serif"} text-xl font-bold sm:text-2xl`}>{t.faq}</h2>
          {t.questions.map(([question, answer]) => <details key={question} className="mt-2 rounded-xl border border-[#d8e0df] bg-white px-4 py-1"><summary className="min-h-11 cursor-pointer py-2 text-sm font-bold text-[#36566a]">{question}</summary><p className="pb-3 text-sm leading-relaxed text-[#526876]">{answer}</p></details>)}
        </section>
      </main>
      <footer className="border-t border-[#dcded8]">
        <div className={shell + " flex flex-wrap items-center gap-x-5 py-3"}>
          {footerPaths.map((href, index) => <Link key={href} href={href} className={link}>{t.footer[index]}</Link>)}
          {!vi && <AnalyticsPreferences light />}
        </div>
      </footer>
      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-[#dcded8] bg-[#faf8f4]/95 px-4 pt-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] shadow-[0_-2px_14px_#142e4214] lg:hidden">
        <a href="#find-class" className="mx-auto flex min-h-12 max-w-xl items-center justify-center gap-2 rounded-xl bg-[#286582] px-4 py-3 text-sm font-bold text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#236580]">{t.cta}<ArrowRight size={18} aria-hidden="true" /></a>
      </div>
    </div>
  );
}
