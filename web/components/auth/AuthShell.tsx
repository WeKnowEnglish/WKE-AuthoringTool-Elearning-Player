import Link from "next/link";
import Image from "next/image";
import { ArrowLeft, BookOpen, LockKeyhole, Mail, School, UserRound, type LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { BrandMark } from "@/components/landing/BrandMark";
import styles from "./Auth.module.css";

export type AuthRole = "student" | "teacher" | "parent";
export type AuthArt = "student" | "teacher" | "signup" | "parent" | "reset";
const art:Record<AuthArt,string>={student:"/brand/practise.webp",teacher:"/brand/teach.webp",signup:"/brand/prepare.webp",parent:"/brand/review.webp",reset:"/brand/teach.webp"};
export function AuthShell({children,backHref="/",backLabel="Back",lang}: {children:ReactNode;backHref?:string;backLabel?:string;lang?:string}){
 return <main className={styles.screen} lang={lang}>
  <div className={styles.card}>
   <header className={styles.header}><Link className={styles.back} href={backHref}><ArrowLeft size={17} aria-hidden/>{backLabel}</Link><Link className={styles.brand} href="/" aria-label="WeKnow English home"><BrandMark className={styles.brandMark}/><span>WeKnow English</span></Link><span className={styles.spacer} aria-hidden/></header>
   {children}
  </div>
 </main>;
}
export function AuthHeading({title,subtitle,artKind,badge,level=1,id}: {title:ReactNode;subtitle?:ReactNode;artKind:AuthArt;badge?:ReactNode;level?:1|2;id?:string}){
 const Heading=level===1?"h1":"h2";
 return <div className={styles.heading}>
  <Image className={styles.illustration} src={art[artKind]} width={256} height={144} alt="" unoptimized/>
  <Heading id={id}>{title}</Heading>
  {badge?<span className={styles.badge}>{badge}</span>:null}
  {subtitle?<p>{subtitle}</p>:null}
 </div>;
}
export function AuthRoleSelector({active,onSelect,studentOnly=false,labels,groupLabel="Account type"}: {active:AuthRole;onSelect?:(role:"student"|"teacher")=>void;studentOnly?:boolean;labels?:Record<AuthRole,string>;groupLabel?:string}){
 const names=labels??{student:"Student",teacher:"Teacher",parent:"Parent"};
 const hrefs={student:"/login?portal=student",teacher:"/login?portal=teacher",parent:"/parent/login"};
 return <div className={styles.roles} role="group" aria-label={groupLabel}>
   {(["student","teacher","parent"] as const).map(role=>role!=="parent"&&onSelect&&!studentOnly
    ? <button key={role} type="button" aria-pressed={active===role} onClick={()=>onSelect(role)} className={styles.role} data-active={active===role||undefined}>{names[role]}</button>
    : active===role?<span key={role} className={styles.role} data-active="true" aria-current="page">{names[role]}</span>:<Link key={role} href={hrefs[role]} className={styles.role}>{names[role]}</Link>)}
 </div>;
}
const icons:Record<string,LucideIcon>={name:UserRound,mail:Mail,password:LockKeyhole,school:School,book:BookOpen};
export function AuthInput({kind,children}: {kind?:keyof typeof icons;children:ReactNode}){
 const Icon=kind?icons[kind]:null;
 return <span className={styles.inputWrap}>{Icon?<Icon size={18} aria-hidden/>:null}{children}</span>;
}
