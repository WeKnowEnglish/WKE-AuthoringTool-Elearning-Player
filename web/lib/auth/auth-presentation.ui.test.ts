// @vitest-environment jsdom
import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach,beforeEach,describe,expect,it,vi } from "vitest";
import { PortalLoginPanel } from "@/components/auth/PortalLoginPanel";
import { ParentLoginPageView } from "@/components/parent/ParentLoginPageView";
import { ParentI18nProvider } from "@/components/parent/ParentI18nProvider";
import { ResetPasswordForm } from "@/app/teacher/reset-password/ResetPasswordForm";

const state=vi.hoisted(()=>({enabled:false,teacherSignup:vi.fn(),register:vi.fn(),track:vi.fn(),diagnostic:vi.fn(),signIn:vi.fn(),signUp:vi.fn(),getUser:vi.fn(),getSession:vi.fn(),reset:vi.fn(),signOut:vi.fn(),updateUser:vi.fn(),push:vi.fn(),refresh:vi.fn()}));
vi.mock("next/link",async()=>{const {createElement}=await import("react");return {default:(props:Record<string,unknown>)=>createElement("a",props)}});
vi.mock("next/image",async()=>{const {createElement}=await import("react");return {default:({unoptimized:_,...props}:Record<string,unknown>)=>createElement("img",props)}});
vi.mock("next/navigation",()=>({useRouter:()=>({push:state.push,refresh:state.refresh})}));
vi.mock("@/lib/react/use-client-hydrated",()=>({useClientHydrated:()=>true}));
vi.mock("@/lib/actions/teacher-beta",()=>({signUpTeacherBeta:state.teacherSignup}));
vi.mock("@/lib/actions/student-auth",()=>({registerStudentAccount:state.register,updateStudentLearningBand:vi.fn()}));
vi.mock("@/lib/auth/student-registration-policy",async()=>({...await vi.importActual<typeof import("@/lib/auth/student-registration-policy")>("@/lib/auth/student-registration-policy"),isStudentSelfRegistrationEnabled:()=>state.enabled}));
vi.mock("@/lib/traffic/conversion-client",()=>({trackTeacherConversion:state.track}));
vi.mock("@/lib/app-diagnostics/client",()=>({recordAppDiagnostic:state.diagnostic}));
vi.mock("@/lib/auth/student-storage-migrate",()=>({migrateLocalStorageToStudentStorageId:vi.fn()}));
vi.mock("@/lib/auth/student-storage-id",()=>({setStudentStorageIdCache:vi.fn()}));
vi.mock("@/lib/mastery/supabase-sync",()=>({ensureMasteryHydratedForCurrentStudent:vi.fn(),pushLocalMasteryBacklogForCurrentStudent:vi.fn()}));
vi.mock("@/lib/progress/local-storage",()=>({setLearningBand:vi.fn()}));
vi.mock("@/lib/actions/parent-notifications",()=>({updateParentPreferredLanguage:vi.fn()}));
vi.mock("@/lib/supabase/client",()=>({createClient:()=>({auth:{signInWithPassword:state.signIn,signUp:state.signUp,getUser:state.getUser,getSession:state.getSession,resetPasswordForEmail:state.reset,signOut:state.signOut,updateUser:state.updateUser}})}));
let container:HTMLDivElement,root:Root;
// React createElement passes children as its third argument; allow that typed form here.
const ParentProviderFixture = ParentI18nProvider as React.ComponentType<{ initialLocale: "en" | "vi"; children?: React.ReactNode }>;
const input=(id:string)=>container.querySelector<HTMLInputElement>("#"+id)!;
function button(label:string){const b=[...container.querySelectorAll("button")].find(b=>b.textContent?.trim()===label);expect(b,label).toBeTruthy();return b!;}
async function fill(id:string,value:string){const el=input(id);expect(el,id).toBeTruthy();await act(async()=>{Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,"value")!.set!.call(el,value);el.dispatchEvent(new Event("input",{bubbles:true}));el.dispatchEvent(new Event("change",{bubbles:true}));});}
async function click(label:string){await act(async()=>{button(label).click()});}
async function submit(){await act(async()=>{container.querySelector("form")!.dispatchEvent(new Event("submit",{bubbles:true,cancelable:true}));});}
async function render(el:React.ReactNode){await act(async()=>root.render(el));}
beforeEach(()=>{vi.clearAllMocks();state.enabled=false;Object.assign(globalThis,{IS_REACT_ACT_ENVIRONMENT:true});container=document.createElement("div");document.body.append(container);root=createRoot(container);
 state.reset.mockResolvedValue({error:null});state.teacherSignup.mockResolvedValue({ok:true,signedIn:false});state.register.mockResolvedValue({ok:false,error:"Synthetic unavailable"});state.signUp.mockResolvedValue({data:{session:null},error:null});state.getSession.mockResolvedValue({data:{session:null}});state.signIn.mockResolvedValue({error:{message:"Synthetic invalid credentials"}});
});
afterEach(async()=>{await act(async()=>root.unmount());container.remove();vi.unstubAllGlobals();});
describe("single student doorway",()=>{
 it("keeps credentials, reveal, join and help but removes band and role gates on returning sign-in",async()=>{
  await render(createElement(PortalLoginPanel,{studentOnly:true,simpleStudentDoor:true}));
  expect(container.querySelector('[aria-label="Account type"]')).toBeNull();
  expect(container.querySelector('[aria-label="Learning space"]')).toBeNull();
  expect(container.querySelector('a[href="/join-class"]')).toBeTruthy();
  expect(container.textContent).toContain("Forgot your secret code?");
  expect(container.textContent).not.toContain("Create a student account");
  expect(input("portal-pin").type).toBe("password");
  await fill("portal-pin","1234");
  await act(async()=>container.querySelector<HTMLButtonElement>('[aria-label="Show secret code"]')!.click());
  expect(input("portal-pin").type).toBe("text");
  expect(input("portal-pin").value).toBe("1234");
  await act(async()=>container.querySelector<HTMLButtonElement>('[aria-label="Hide secret code"]')!.click());
  expect(input("portal-pin").type).toBe("password");
 });
 it("allows band selection only in existing authorized self-registration mode",async()=>{
  state.enabled=true;
  await render(createElement(PortalLoginPanel,{studentOnly:true,simpleStudentDoor:true}));
  expect(container.querySelector('[aria-label="Learning space"]')).toBeNull();
  await click("Create a student account");expect(container.querySelector('[aria-label="Learning space"]')).toBeTruthy();
  await click("Secondary");await fill("portal-username","demo_student");await fill("portal-pin","123456");await submit();
  expect(state.register).toHaveBeenCalledWith({username:"demo_student",pin:"123456",learningBand:"a2"});
  await click("Already registered? Sign in");expect(container.querySelector('[aria-label="Learning space"]')).toBeNull();
 });
});
describe("shared auth presentation — synthetic boundaries",()=>{
 it("retains disabled student signup gate, exact username and PIN sign-in validation",async()=>{
  await render(createElement(PortalLoginPanel,{learningBand:"a1",studentOnly:true}));
  expect(container.textContent).toContain("New student accounts are created with a teacher or parent");
  expect(container.textContent).not.toContain("Create a student account");
  expect(input("portal-pin").maxLength).toBe(6);expect(input("portal-pin").pattern).toBe("\\d{4,6}");
  await fill("portal-username","demo_student");await fill("portal-pin","12");await submit();
  expect(container.textContent).toMatch(/Secret code must be 4[-–]6 numbers\./);
  expect(state.signIn).not.toHaveBeenCalled();await fill("portal-pin","1234");await submit();
  expect(state.signIn).toHaveBeenCalledOnce();expect(container.textContent).toContain("Wrong username or secret code.");
 });
 it("keeps six-digit signup policy and selected signup band",async()=>{
  state.enabled=true;await render(createElement(PortalLoginPanel,{}));await click("Create a student account");
  expect(input("portal-pin").pattern).toBe("\\d{6}");
  await fill("portal-username","demo_student");await fill("portal-pin","1234");await submit();expect(state.register).not.toHaveBeenCalled();
  await click("Secondary");await fill("portal-pin","123456");await submit();
  expect(state.register).toHaveBeenCalledWith({username:"demo_student",pin:"123456",learningBand:"a2"});expect(state.signIn).not.toHaveBeenCalled();
 });
 it("uses original teacher login API payload and recovery link",async()=>{
  const fetchMock=vi.fn().mockResolvedValue({ok:false,json:async()=>({ok:false,error:"Synthetic rejected"})});vi.stubGlobal("fetch",fetchMock);
  await render(createElement(PortalLoginPanel,{defaultPortal:"teacher",initialTeacherMode:"sign_in",nextPath:"/teacher/classes"}));
  await fill("portal-teacher-email"," teacher@example.invalid ");await fill("portal-teacher-password","examplepassword");await submit();
  expect(fetchMock).toHaveBeenCalledWith("/api/auth/password-login",expect.objectContaining({method:"POST",credentials:"same-origin",body:JSON.stringify({email:"teacher@example.invalid",password:"examplepassword",expectedRole:"teacher"})}));
  expect(container.textContent).toContain("Synthetic rejected");await click("Forgot password?");
  expect(state.reset).toHaveBeenCalledWith("teacher@example.invalid",expect.objectContaining({redirectTo:expect.stringContaining("teacher%2Freset-password")}));
  expect(container.textContent).toContain("Check your email for a reset link.");
 });
 it("retains teacher signup next path, precise fields, 10-character rule, conversion events and neutral email confirmation",async()=>{
  await render(createElement(PortalLoginPanel,{defaultPortal:"teacher",initialTeacherMode:"sign_up",nextPath:"/teacher/activity-builder"}));
  expect(input("teacher-signup-password").minLength).toBe(10);expect(input("teacher-signup-school").required).toBe(false);expect(state.track).toHaveBeenCalledWith("signup_form_opened");
  await fill("teacher-signup-fullName","Example Teacher");await fill("teacher-signup-email","teacher@example.invalid");await fill("teacher-signup-password","examplepassword");await submit();
  expect(state.teacherSignup).toHaveBeenCalledWith({fullName:"Example Teacher",email:"teacher@example.invalid",school:"",password:"examplepassword",website:""},"/teacher/activity-builder");
  expect(state.track).toHaveBeenCalledWith("signup_submit_clicked");expect(container.textContent).toContain("If this email can be registered");expect(container.textContent).toContain("Check your email");
  expect(container.textContent).toContain("if one is included");
  expect(container.querySelector('a[href="/auth/verify-email"]')?.textContent).toBe("I have a verification code");
 });
 it("keeps invitation destination and parent language/create flow",async()=>{
  const next="/parent/invitations/fixture-only";
  await render(createElement(ParentProviderFixture,{initialLocale:"en"},createElement(ParentLoginPageView,{nextPath:next,invitationMode:true})));
  await click("VI");expect(container.textContent).toContain("Đăng nhập để tiếp tục");await click("EN");
  await click("Create a parent account");expect(input("parent-password").minLength).toBe(8);
  await fill("parent-display-name","Example Parent");await fill("parent-email","PARENT@example.invalid");await fill("parent-password","examplepass");await submit();
  expect(state.signUp).toHaveBeenCalledWith({email:"parent@example.invalid",password:"examplepass",options:{emailRedirectTo:expect.stringContaining("parent%2Finvitations%2Ffixture-only"),data:{display_name:"Example Parent"}}});
  expect(container.textContent).toContain("return to this invitation");
 });
 it("shows a truthful teacher cross-device confirmation notice without provider internals",async()=>{
  await render(createElement(PortalLoginPanel,{defaultPortal:"teacher",initialTeacherMode:"sign_in",initialError:"email_link_signin_browser"}));
  expect(container.textContent).toContain("Your email may already be confirmed");
  expect(container.textContent).toContain("Try signing in with your email and password");
  expect(container.textContent).not.toContain("PKCE");
  expect(input("portal-teacher-email")).toBeTruthy();
  expect(container.querySelector('a[href="/auth/verify-email"]')?.textContent).toBe("Have a signup verification code?");
 });
 it("shows separate actionable recovery guidance without claiming password changed",async()=>{
  await render(createElement(PortalLoginPanel,{defaultPortal:"teacher",initialTeacherMode:"sign_in",initialError:"email_link_recovery_browser"}));
  expect(container.textContent).toContain("Request a new password reset here");
  expect(container.textContent).not.toContain("Password updated");
 });
 it("shows a localized parent callback notice without blocking sign-in",async()=>{
  await render(createElement(ParentProviderFixture,{initialLocale:"en"},createElement(ParentLoginPageView,{nextPath:"/parent",emailLinkError:"email_link_signin_browser"})));
  expect(container.textContent).toContain("Your email may already be confirmed");
  expect(input("parent-email")).toBeTruthy();
  await click("VI");
  expect(container.textContent).not.toContain("Your email may already be confirmed");
 });
 it("shows a safe no-session reset state, with no password mutation",async()=>{
  await render(createElement(ResetPasswordForm));expect(container.textContent).toContain("No active reset session");expect(container.querySelector("form")).toBeNull();expect(state.updateUser).not.toHaveBeenCalled();
 });
});
