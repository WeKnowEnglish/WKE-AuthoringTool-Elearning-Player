import { redirect } from "next/navigation";

/** Shareable signup entry; one canonical form keeps signup behavior consistent. */
export default function TeacherSignupPage() {
  redirect("/login?portal=teacher&mode=signup");
}
