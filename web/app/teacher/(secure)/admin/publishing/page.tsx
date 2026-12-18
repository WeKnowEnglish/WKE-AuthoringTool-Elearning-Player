import { notFound } from "next/navigation";
import { AdminSubnav } from "@/components/teacher/admin/AdminSubnav";
import { requireAdminContext } from "@/lib/admin/admin-context";
import PreviewForm from "./PreviewForm";

export const metadata = { title: "Publishing Desk — Admin", robots: { index: false, follow: false } };

export default async function Page() {
  if (!(await requireAdminContext()).ok) notFound();
  return <main className="space-y-5">
    <AdminSubnav active="publishing" />
    <h1 className="text-3xl font-bold">Publishing Desk</h1>
    <p className="rounded-lg bg-amber-50 p-4 text-amber-950">Preview only. Your text and cover stay in this tab. Refreshing clears them. Saving and publishing are disabled.</p>
    <PreviewForm />
  </main>;
}
