"use client";

import { useEffect, useRef, useState, useId, type ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { FREE_PLAY_PATH } from "@/lib/free-play/path";
import { ArrowRight, BookOpen, ChevronDown, ChevronUp, ClipboardList, FileText, Gamepad2, Layers, Mail, Search, SlidersHorizontal, Users, X } from "lucide-react";
import { AdultContactForm } from "@/components/marketing/AdultContactForm";
import { useClientHydrated } from "@/lib/react/use-client-hydrated";
import { DEFAULT_RESOURCE_FILTERS, RESOURCE_AGES, RESOURCE_CATEGORIES, RESOURCE_FORMATS, filterPublicResources, type ResourceCard, type ResourceFilters } from "@/lib/lesson-plans/public-resource-catalog";

const PAGE_SIZE = 12;
const shell = "mx-auto w-full max-w-[1320px] px-3 sm:px-8";
const focus = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#236580]";
const categoryIcons = {"All resources": Layers, "Classroom packs": Users, "Lesson plans": ClipboardList, "Printables": FileText, "Easy readers": BookOpen, "Games & activities": Gamepad2};
const tones = {"Classroom packs": "bg-[#e8efe5] text-[#3e6548]", "Lesson plans": "bg-[#efeaf4] text-[#514575]", "Printables": "bg-[#e8f0f4] text-[#205b78]", "Easy readers": "bg-[#f5ebcf] text-[#52602e]", "Games & activities": "bg-[#e0edf2] text-[#205b78]"};
const control = "min-h-11 w-full min-w-0 rounded-lg border border-[#bccbd0] bg-white px-2.5 py-2 text-sm text-[#17354a] " + focus;
const link = "inline-flex min-h-11 items-center gap-1 font-semibold text-[#205b78] hover:underline " + focus;

function Thumbnail({item}: {item:ResourceCard}) {
  const [failed,setFailed] = useState(false);
  const Icon = categoryIcons[item.category];
  return <div className={"relative flex h-[110px] items-center justify-center overflow-hidden rounded-t-xl border-b border-[#dce3e2] sm:h-[160px] " + tones[item.category]}>
    {item.image && !failed ? <Image src={item.image.src} alt={item.image.alt} width={600} height={360} unoptimized loading="lazy" onError={()=>setFailed(true)} className="h-full w-full object-contain p-2 sm:p-3" />
      : <div aria-hidden="true" className="flex w-full items-center gap-3 px-3 sm:px-7"><Icon className="size-9 shrink-0 opacity-80 sm:size-12" /><div className="min-w-0"><span className="block text-[10px] font-bold uppercase tracking-wider sm:text-xs">{item.category}</span><span className="mt-1 block font-serif text-sm leading-tight font-semibold sm:text-lg">{item.title}</span></div></div>}
  </div>;
}

function ResourceTile({item}: {item:ResourceCard}) {
  if (item.playHref) return <li className="min-w-0">
    <article data-resource-topic={item.id} className="flex h-full min-w-0 flex-col overflow-hidden rounded-xl border border-[#d4dedf] bg-white shadow-sm">
      <Thumbnail item={item}/>
      <div className="flex min-w-0 flex-1 flex-col p-2.5 sm:p-4">
        <div className="flex flex-wrap gap-1 text-[10px] leading-tight font-semibold sm:text-xs">
          {item.levels.map(level=><span key={level} className="rounded-md bg-[#e0edf2] px-1.5 py-1 text-[#205b78]">{level}</span>)}
          <span className="rounded-md bg-[#e8efe5] px-1.5 py-1 text-[#3e6548]">Classroom pack</span>
          <span className="rounded-md bg-[#e0edf2] px-1.5 py-1 text-[#205b78]">Online play</span>
        </div>
        <h3 className="mt-2 break-words font-serif text-base leading-tight font-bold text-[#17354a] sm:text-xl">{item.title}</h3>
        <p className="mt-1.5 text-xs leading-relaxed text-[#526876] sm:text-sm">{item.summary}</p>
        <p className="mt-2 text-[10px] font-medium leading-relaxed text-[#526876] sm:text-xs">{item.audience} · {item.formats.join(" · ")}</p>
        <div className="mt-auto grid gap-1 pt-3">
          {/* Full document transition keeps the anonymous notebook separate from adult marketing. */}
          {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
          <a href={item.playHref} aria-label={"Play " + item.title + " online"} className={"inline-flex min-h-11 items-center justify-center gap-1 rounded-lg bg-[#226784] px-2 text-center text-xs font-extrabold text-white hover:bg-[#174c65] sm:text-sm " + focus}><Gamepad2 size={17} aria-hidden="true" className="shrink-0"/> Play online</a>
          <span className="text-center text-[10px] text-[#526876]">No account or email</span>
          <Link href={item.href} aria-label={"View " + item.title + " teaching pack"} className={"inline-flex min-h-11 items-center justify-center gap-1 rounded-lg border border-[#8cabb8] px-2 text-center text-xs font-bold text-[#205b78] hover:bg-[#e8f0f4] sm:text-sm " + focus}>View teaching pack <ArrowRight size={14} aria-hidden="true" className="shrink-0"/></Link>
          <span className="text-center text-[10px] text-[#526876]">Free email unlock for files</span>
        </div>
      </div>
    </article>
  </li>;
  const TileLink = item.href === FREE_PLAY_PATH ? "a" : Link;
  return <li className="min-w-0">
    <TileLink href={item.href} aria-label={"View " + item.title} className={"group flex h-full min-w-0 flex-col overflow-hidden rounded-xl border border-[#d4dedf] bg-white shadow-sm transition-colors hover:border-[#7399aa] hover:shadow-md " + focus}>
      <Thumbnail item={item} />
      <div className="flex min-w-0 flex-1 flex-col p-2.5 sm:p-4">
        <div className="flex flex-wrap gap-1 text-[10px] leading-tight font-semibold sm:text-xs">
          {item.levels.map(level => <span key={level} className="rounded-md bg-[#e0edf2] px-1.5 py-1 text-[#205b78]">{level}</span>)}
          <span className={"rounded-md px-1.5 py-1 " + tones[item.category]}>{item.category}</span>
        </div>
        <h3 className="mt-2 break-words font-serif text-base leading-tight font-bold text-[#17354a] sm:text-xl">{item.title}</h3>
        <p className="mt-1.5 text-xs leading-relaxed text-[#526876] sm:text-sm">{item.summary}</p>
        <p className="mt-2 text-[10px] font-medium leading-relaxed text-[#526876] sm:text-xs">{item.audience} · {item.formats.join(" · ")}</p>
        <span className="mt-auto flex min-h-10 flex-wrap items-end justify-between gap-x-2 pt-2 text-xs font-bold text-[#205b78] sm:text-sm"><span className="flex items-center gap-1">View resource <ArrowRight size={14} aria-hidden="true" className="shrink-0" /></span><span className="text-[10px] leading-snug font-normal text-[#526876]">{item.access}</span></span>
      </div>
    </TileLink>
  </li>;
}

function ResourceEmailTab() {
  const id = useId();
  const hydrated = useClientHydrated();
  const trigger = useRef<HTMLButtonElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const close = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const [formKey, setFormKey] = useState(0);
  function show() {
    if (!dialog.current || dialog.current.open) return;
    dialog.current.showModal();
    setOpen(true);
    close.current?.focus();
  }
  function onClose() {
    setOpen(false);
    setFormKey(n => n + 1);
    requestAnimationFrame(() => trigger.current?.focus({preventScroll: true}));
  }
  return <>
    <button ref={trigger} type="button" disabled={!hydrated} hidden={open} onClick={show} aria-haspopup="dialog" aria-controls={id} className={"fixed bottom-[env(safe-area-inset-bottom)] right-[max(.5rem,env(safe-area-inset-right))] z-30 inline-flex min-h-12 max-w-[calc(100%_-_1rem)] items-center justify-center gap-2 rounded-t-xl border border-b-0 border-[#1b536d] bg-[#226784] px-3 py-2.5 text-sm font-bold text-white shadow-[0_-2px_14px_#17354a26] disabled:opacity-60 sm:right-6 sm:px-5 " + focus}><Mail size={18} aria-hidden="true" className="shrink-0" /> Get free teaching resources <ChevronUp size={17} aria-hidden="true" className="shrink-0" /></button>
    <dialog id={id} ref={dialog} onClose={onClose} aria-labelledby={id+"-title"} className="m-auto max-h-[calc(100dvh_-_1rem)] w-[calc(100%_-_1rem)] max-w-lg overflow-y-auto rounded-2xl border border-[#d4e2e6] bg-[#faf8f4] p-4 text-[#17354a] shadow-2xl backdrop:bg-[#142e42]/50 sm:p-6">
      <div className="mb-3 flex items-start justify-between gap-3"><h2 id={id+"-title"} className="font-serif text-xl font-bold sm:text-2xl">Free teaching resources</h2><button ref={close} type="button" onClick={()=>dialog.current?.close()} aria-label="Not now, close resource contact" className={"inline-flex min-h-11 shrink-0 items-center gap-1 rounded-lg bg-white px-2 text-xs font-bold text-[#205b78] " + focus}>Not now <X size={17} aria-hidden="true" /></button></div>
      <AdultContactForm key={formKey} purpose="free_resources" placement="resources" inline />
    </dialog>
  </>;
}

export function ResourceDownloadCollection({children}: {children: ReactNode}) {
  const details = useRef<HTMLDetailsElement>(null);
  useEffect(() => {
    function reveal() {
      if (location.hash === "#teacher-lesson-plans" || location.hash === "#mini-series-email" || location.hash.startsWith("#lesson-pack-")) {
        if (details.current) details.current.open = true;
        requestAnimationFrame(() => document.getElementById(location.hash.slice(1))?.scrollIntoView({block: "start"}));
      }
    }
    reveal();
    window.addEventListener("hashchange", reveal);
    return () => window.removeEventListener("hashchange", reveal);
  }, []);
  return <details ref={details} className="rounded-xl border border-[#d4dedf] bg-white px-3 sm:px-5">
    <summary className={"flex min-h-12 cursor-pointer items-center justify-between gap-2 text-sm font-bold " + focus}><span className="flex items-center gap-2"><ClipboardList size={18} aria-hidden="true" /> Unlock or download the complete mini-series collection</span><ChevronDown size={18} aria-hidden="true" className="shrink-0" /></summary>
    <div className="pb-5">{children}</div>
  </details>;
}

export function PublicResourceLibrary({items, children, navigation}: {items: ResourceCard[]; children: ReactNode; navigation: ReactNode}) {
  const [filters, setFilters] = useState<ResourceFilters>(DEFAULT_RESOURCE_FILTERS);
  const [limit, setLimit] = useState(PAGE_SIZE);
  const [showFilters, setShowFilters] = useState(false);
  const result = filterPublicResources(items, filters);
  const changed = JSON.stringify(filters) !== JSON.stringify(DEFAULT_RESOURCE_FILTERS);
  function change<K extends keyof ResourceFilters>(key:K, value:ResourceFilters[K]) {
    setFilters(previous => ({...previous,[key]:value}));
    setLimit(PAGE_SIZE);
  }
  function reset() {
    setFilters(DEFAULT_RESOURCE_FILTERS);
    setLimit(PAGE_SIZE);
  }
  const categories = ["All resources", ...RESOURCE_CATEGORIES] as const;
  return <main className="bg-[#f7f5f0] text-[#17354a]" aria-label="Resource library">
    <section aria-labelledby="resources-page-heading" className="border-b border-[#d4e2e8] bg-[#e8f0f4]">
      <div className={shell+" py-6 sm:py-9"}>
        <nav aria-label="Breadcrumb" className="mb-2 text-xs font-medium text-[#526876]"><Link href="/" className="hover:underline">Home</Link> <span aria-hidden="true">/</span> Resources</nav>
        <h1 id="resources-page-heading" className="font-serif text-[clamp(2rem,4.5vw,3.3rem)] leading-tight font-bold text-[#142e42]">Free English teaching resources</h1>
        <p className="mt-2 text-sm leading-relaxed text-[#385367] sm:text-lg">Ready-to-use materials for online and in-person tutors.</p>
        <a href={FREE_PLAY_PATH} className={"mt-4 inline-flex min-h-12 items-center gap-2 rounded-xl bg-[#226784] px-4 py-3 text-sm font-extrabold text-white hover:bg-[#174c65] " + focus}><Gamepad2 size={22} aria-hidden="true"/> Play free English games <ArrowRight size={17} aria-hidden="true"/></a>
        <p className="mt-2 text-xs text-[#385367]">For kids and teachers · No email or account needed to play.</p>
        <div className="mt-4 flex min-h-12 max-w-3xl items-center gap-2 rounded-xl border border-[#aec6d1] bg-white px-3 focus-within:outline-2 focus-within:outline-[#236580]">
          <Search size={21} aria-hidden="true" className="shrink-0 text-[#205b78]" />
          <label htmlFor="public-resource-search" className="sr-only">Search resources, topics or skills</label>
          <input id="public-resource-search" type="search" value={filters.q} placeholder="Search resources, topics or skills…" onChange={event=>change("q",event.target.value)} className="min-h-12 min-w-0 flex-1 bg-transparent text-base outline-none" />
          {filters.q && <button aria-label="Clear search" type="button" onClick={()=>change("q","")} className={"flex min-h-11 shrink-0 items-center px-1 " + focus}><X size={19}/></button>}
        </div>
      </div>
    </section>
    <div className={shell+" pb-8 pt-3 sm:pt-5"}>
      <nav aria-label="Resource categories" className="-mx-1 flex gap-1 overflow-x-auto px-1 pb-1 sm:grid sm:grid-cols-6 sm:gap-2">
        {categories.map(category => { const Icon = categoryIcons[category]; return <button key={category} type="button" aria-pressed={filters.category===category} onClick={()=>change("category",category)} className={"flex min-h-[70px] min-w-[98px] shrink-0 flex-col items-center justify-center gap-1 rounded-xl border px-2 py-2 text-center text-xs leading-tight font-bold sm:min-w-0 sm:text-sm " + focus + (filters.category===category ? " border-[#226784] bg-[#e0edf2] text-[#205b78]" : " border-[#d4dedf] bg-white hover:bg-[#edf2f3]")}><Icon size={23} aria-hidden="true" />{category}</button>;})}
      </nav>
      <div className="mt-3 flex items-center justify-between gap-2 sm:hidden">
        <button type="button" aria-expanded={showFilters} aria-controls="resource-filters" onClick={()=>setShowFilters(!showFilters)} className={"inline-flex min-h-11 items-center gap-2 rounded-lg border border-[#bccbd0] bg-white px-3 text-sm font-bold " + focus}><SlidersHorizontal size={17} aria-hidden="true" /> Filters</button>
        <label className="flex min-w-0 items-center gap-1 text-xs">Sort <select aria-label="Sort resources" className={control} value={filters.sort} onChange={e=>change("sort",e.target.value as ResourceFilters["sort"])}><option>Recommended</option><option>Title A–Z</option></select></label>
      </div>
      <section id="resource-filters" aria-label="Filter resources" className={"mt-3 grid grid-cols-2 items-end gap-2 rounded-xl border border-[#d4dedf] bg-white p-3 sm:grid-cols-4 sm:gap-4 " + (showFilters ? "" : "hidden sm:grid")}>
        <label className="min-w-0 text-xs font-bold text-[#385367] sm:text-sm">Learner age<select aria-label="Learner age" className={control+" mt-1"} value={filters.age} onChange={e=>change("age",e.target.value as ResourceFilters["age"])}>{["All ages",...RESOURCE_AGES].map(age=><option key={age}>{age}</option>)}</select></label>
        <label className="min-w-0 text-xs font-bold text-[#385367] sm:text-sm">Language level<select aria-label="Language level" className={control+" mt-1"} value={filters.level} onChange={e=>change("level",e.target.value as ResourceFilters["level"])}>{["All levels","A1","A2"].map(level=><option key={level}>{level}</option>)}</select></label>
        <label className="min-w-0 text-xs font-bold text-[#385367] sm:text-sm">Format<select aria-label="Format" className={control+" mt-1"} value={filters.format} onChange={e=>change("format",e.target.value as ResourceFilters["format"])}>{["All formats",...RESOURCE_FORMATS].map(format=><option key={format}>{format}</option>)}</select></label>
        <label className="hidden min-w-0 text-xs font-bold text-[#385367] sm:block sm:text-sm">Sort<select aria-label="Sort resources" className={control+" mt-1"} value={filters.sort} onChange={e=>change("sort",e.target.value as ResourceFilters["sort"])}><option>Recommended</option><option>Title A–Z</option></select></label>
      </section>
      <div className="my-3 flex items-center justify-between gap-3">
        <h2 className="font-serif text-lg font-bold sm:text-2xl">{filters.category}</h2>
        <div className="flex items-center gap-3 text-xs font-medium text-[#526876] sm:text-sm"><span role="status">{result.length} {result.length===1?"resource":"resources"}</span>{changed && <button type="button" onClick={reset} className={link}>Clear filters</button>}</div>
      </div>
      {result.length > 0 ? <>
        <ul aria-label="Matching teaching resources" className="grid grid-cols-2 items-stretch gap-2 sm:gap-4 lg:grid-cols-3">{result.slice(0,limit).map(item=><ResourceTile key={item.id} item={item} />)}</ul>
        {result.length>limit && <div className="mt-5 text-center"><button type="button" onClick={()=>setLimit(n=>n+PAGE_SIZE)} className={"min-h-12 rounded-lg border border-[#8cabb8] bg-white px-5 text-sm font-bold text-[#205b78] hover:bg-[#e8f0f4] " + focus}>Show more resources ({Math.min(result.length-limit,PAGE_SIZE)})</button></div>}
      </> : <div className="rounded-xl border border-[#d4dedf] bg-white p-7 text-center"><BookOpen size={32} aria-hidden="true" className="mx-auto mb-2 text-[#205b78]" /><h3 className="font-serif text-lg font-bold">No matching resources yet</h3><p className="mt-2 text-sm text-[#526876]">Try another search, or broaden the age, level or format filters. We are growing the collection.</p><button type="button" onClick={reset} className={link+" mt-2"}>Clear filters</button></div>}
      <div className="mt-6 grid gap-3 sm:mt-9">
        <ResourceDownloadCollection>{children}</ResourceDownloadCollection>
        <details className="rounded-xl border border-[#d4dedf] bg-white px-3 sm:px-5">
          <summary className={"min-h-12 cursor-pointer py-3 text-sm font-bold " + focus}>Full resource index</summary>
          <ul className="grid gap-x-6 gap-y-0 pb-4 sm:grid-cols-2 lg:grid-cols-3">{items.map(item=><li key={item.id}>
            {item.href===FREE_PLAY_PATH ? <a href={item.href} className={link+" text-sm"}>{item.title}</a> : <Link href={item.href} className={link+" text-sm"}>{item.title}</Link>}
            {item.playHref && <span className="block">
              {/* eslint-disable-next-line @next/next/no-html-link-for-pages -- isolate child practice from adult document */}
              <a href={item.playHref} className={link+" text-xs"}>Play {item.title} online</a>
              {item.legacyPracticeHref && <Link href={item.legacyPracticeHref} className={link+" ml-2 text-xs"}>Original interactive practice</Link>}
            </span>}
          </li>)}</ul>
        </details>
        {navigation}
      </div>
      <ResourceEmailTab/>
    </div>
  </main>;
}
