import Image from "next/image";
import Link from "next/link";
import { ArrowDownToLine, ArrowRight, Printer, Snowflake } from "lucide-react";
import { MarketingPageShell } from "@/components/marketing/MarketingPageShell";
import { AdultContactForm } from "@/components/marketing/AdultContactForm";
import {
  SEASONAL_HUB_PATH,
  SEASONAL_PACKS,
  WINTER_SCIENCE_PATH,
  type SeasonalPack,
} from "@/lib/lesson-plans/seasonal-printables";
import { buildBreadcrumbJsonLd, type BreadcrumbItem } from "@/lib/seo/json-ld";
import styles from "@/app/(seasonal)/resources/printables.module.css";

const baseBreadcrumbs = [
  { name: "Home", path: "/" },
  { name: "Resources", path: "/resources" },
  { name: "Winter printables", path: SEASONAL_HUB_PATH },
];

function BreadcrumbData({ items }: { items: BreadcrumbItem[] }) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(buildBreadcrumbJsonLd(items)).replace(/</g, "\\u003c") }}
    />
  );
}

function Download({ pack, subtle = false }: { pack: SeasonalPack; subtle?: boolean }) {
  return (
    <a
      className={subtle ? styles.downloadSubtle : styles.download}
      href={pack.downloadPath}
      aria-label={`Download ${pack.title} PDF`}
    >
      <ArrowDownToLine size={18} aria-hidden="true" />
      {subtle ? "PDF" : "Download free PDF"}
    </a>
  );
}

function Preview({ preview, eager }: { preview: SeasonalPack["preview"]; eager?: boolean }) {
  return (
    <figure className={styles.preview}>
      <div className={styles.previewMat}>
        <Image
          src={preview.src}
          alt={preview.alt}
          width={800}
          height={1132}
          loading={eager ? "eager" : "lazy"}
          unoptimized
        />
      </div>
      <figcaption>{preview.caption}</figcaption>
    </figure>
  );
}

/** Seasonal PDFs stay freely available. This is a separate, optional teacher path. */
function MoreTeacherResources() {
  return (
    <section className={styles.teacherResources} aria-labelledby="more-teacher-resources-heading">
      <h2 id="more-teacher-resources-heading">More free materials for teachers</h2>
      <p>These winter PDFs are still free to download without email or an account. For editable lesson plans and classroom packs, preview the materials and use an adult email address to unlock the full files.</p>
      <Link href="/resources#teacher-lesson-plans" className={styles.detailsLink}>
        Explore free lesson-plan packs <ArrowRight size={16} aria-hidden="true" />
      </Link>
      <AdultContactForm purpose="teacher_beta" placement="resources" />
    </section>
  );
}

function PrintNote({ children }: { children?: React.ReactNode }) {
  return (
    <section className={styles.printNote} aria-labelledby="print-heading">
      <Printer size={23} aria-hidden="true" />
      <div>
        <h2 id="print-heading">How to print</h2>
        <p>
          The PDFs are set up for A4. On US Letter paper, choose <strong>Fit</strong> or{" "}
          <strong>Scale to fit</strong> in your print dialog and check the preview before printing.
        </p>
        {children}
      </div>
    </section>
  );
}

function RelatedResources({ active }: { active?: SeasonalPack }) {
  return (
    <nav className={styles.related} aria-labelledby="related-heading">
      <h2 id="related-heading">{active ? "More free winter printables" : "More classroom ideas"}</h2>
      <ul>
        {active
          ? SEASONAL_PACKS.filter((pack) => pack.slug !== active.slug).map((pack) => (
              <li key={pack.slug}><Link href={pack.path}>{pack.title}</Link></li>
            ))
          : null}
        {active ? <li><Link href={SEASONAL_HUB_PATH}>See all winter printables</Link></li> : null}
        <li><Link href="/articles/no-prep-english-games">No-prep English games</Link></li>
        <li><Link href="/resources">All free teaching resources</Link></li>
      </ul>
    </nav>
  );
}

export function SeasonalPrintablesHub() {
  return (
    <MarketingPageShell breadcrumbs={baseBreadcrumbs}>
      <BreadcrumbData items={baseBreadcrumbs} />
      <div className={styles.page} data-theme="evergreen">
        <header className={styles.hubHero}>
          <Snowflake size={132} aria-hidden="true" className={styles.heroFlake} />
          <div className={styles.heroCopy}>
            <p className={styles.eyebrow}>The winter print shelf</p>
            <h1>Free Christmas and winter printables</h1>
            <p className={styles.lead}>
              Pick something for your class or a quiet afternoon at home. Colour a winter picture,
              read and match words, practise maths or investigate winter science. Choose a Christmas
              activity or something for a class that isn’t celebrating.
            </p>
            <div className={styles.tags} aria-label="Pack details">
              <span>{SEASONAL_PACKS.length} free PDFs</span>
              <span>Primary pupils</span>
              <span>No sign-up</span>
            </div>
          </div>
        </header>

        <section className={styles.section} aria-labelledby="choose-heading">
          <h2 id="choose-heading">Choose a pack</h2>
          <p>Choose by age or activity. Open a pack to see its page-by-page printing guide.</p>
          <div className={styles.cardGrid}>
            {[...SEASONAL_PACKS].sort((a, b) => Number(b.path === WINTER_SCIENCE_PATH) - Number(a.path === WINTER_SCIENCE_PATH)).map((pack) => (
              <article key={pack.slug} className={styles.card} data-theme={pack.theme}>
                <Preview preview={pack.preview} />
                <div className={styles.cardCopy}>
                  <p className={styles.eyebrow}>{pack.category}</p>
                  <h3><Link href={pack.path}>{pack.title}</Link></h3>
                  <p>{pack.summary}</p>
                  <p className={styles.cardFacts}>{pack.audience} · {pack.pageCount}-page PDF</p>
                  <div className={styles.cardActions}>
                    <Link className={styles.detailsLink} href={pack.path} aria-label={`See ${pack.title}`}>
                      See pack <ArrowRight size={16} aria-hidden="true" />
                    </Link>
                    <Download pack={pack} subtle />
                  </div>
                </div>
              </article>
            ))}
          </div>
        </section>

        <MoreTeacherResources />
        <PrintNote>
          <p>
            Print just the pupil pages you need. Use the page guides on each pack to keep teacher notes
            and answers separate.
          </p>
        </PrintNote>
        <RelatedResources />
      </div>
    </MarketingPageShell>
  );
}

export function SeasonalPrintablePackPage({ pack }: { pack: SeasonalPack }) {
  const breadcrumbs = [...baseBreadcrumbs, { name: pack.shortTitle, path: pack.path }];

  return (
    <MarketingPageShell breadcrumbs={breadcrumbs}>
      <BreadcrumbData items={breadcrumbs} />
      <article className={styles.page} data-theme={pack.theme}>
        <header className={styles.packHero}>
          <div className={styles.heroCopy}>
            <p className={styles.eyebrow}>{pack.category}</p>
            <h1>{pack.title}</h1>
            <p className={styles.lead}>{pack.lead}</p>
            <div className={styles.tags} aria-label="Pack details">
              <span>{pack.audience}</span>
              <span>{pack.pageCount}-page PDF</span>
            </div>
            <Download pack={pack} />
            <p className={styles.helper}>No email or account needed.</p>
          </div>
          <Preview preview={pack.preview} eager />
        </header>

        <MoreTeacherResources />
        <section className={styles.section} aria-labelledby="contents-heading">
          <h2 id="contents-heading">What’s in the PDF?</h2>
          <dl className={styles.pageRanges}>
            <div><dt>Pupil activities</dt><dd>{pack.pupilPages}</dd></div>
            <div><dt>For teachers and adults</dt><dd>{pack.teacherPages}</dd></div>
          </dl>
          <ul className={styles.pageList}>
            {pack.contents.map((group) => (
              <li key={group.label}>
                <span className={styles.pageLabel}>{group.pages}</span>
                <div><h3>{group.label}</h3><p>{group.detail}</p></div>
              </li>
            ))}
          </ul>
        </section>

        <section className={styles.example} aria-labelledby="example-heading">
          <h2 id="example-heading">{pack.example.title}</h2>
          <p className={styles.examplePrompt}>{pack.example.prompt}</p>
          <p>{pack.example.detail}</p>
        </section>


        {pack.secondPreview ? (
          <section className={styles.sampleSection} aria-labelledby="second-preview-heading">
            <div>
              <h2 id="second-preview-heading">A look inside the KS2 section</h2>
              <p>
                On page 12, pupils follow the arrows from a seed plant to a wood mouse
                to a barn owl, then explain what might happen if fewer seeds are available.
              </p>
              <Download pack={pack} />
            </div>
            <Preview preview={pack.secondPreview} />
          </section>
        ) : null}
        <PrintNote><p>{pack.teacherTip}</p></PrintNote>
        <RelatedResources active={pack} />
      </article>
    </MarketingPageShell>
  );
}
