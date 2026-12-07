import { EmailSessionBridge } from "@/components/auth/EmailSessionBridge";

export const metadata = { title: "Verify your email — We Know English", robots: { index: false, follow: false }, referrer: "no-referrer" as const };

export default function AuthEmailPage() {
  return <main className="mx-auto flex min-h-dvh max-w-md items-center px-4"><EmailSessionBridge /></main>;
}
