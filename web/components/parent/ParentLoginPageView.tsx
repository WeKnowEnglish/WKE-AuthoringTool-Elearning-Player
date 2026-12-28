"use client";
import { AuthShell, AuthRoleSelector } from "@/components/auth/AuthShell";
import { ParentAuthForm } from "@/components/parent/ParentAuthForm";
import { useParentI18n } from "@/components/parent/ParentI18nProvider";
import { ParentLanguageToggle } from "@/components/parent/ParentLanguageToggle";

export function ParentLoginPageView({nextPath,invitationMode=false,emailLinkError}: {nextPath:string;invitationMode?:boolean;emailLinkError?:string}){
 const {t,locale}=useParentI18n();
 return <AuthShell lang={locale} backLabel={t("login.back")} backHref={invitationMode?"/parent/login?next="+encodeURIComponent(nextPath):"/"}>
   {!invitationMode?<AuthRoleSelector active="parent" groupLabel={t("login.accountType")} labels={{student:t("login.studentRole"),teacher:t("login.teacherRole"),parent:t("login.parentRole")}}/>:null}
   <ParentLanguageToggle variant="auth"/>
   <ParentAuthForm nextPath={nextPath} invitationMode={invitationMode} emailLinkError={emailLinkError}/>
 </AuthShell>;
}
