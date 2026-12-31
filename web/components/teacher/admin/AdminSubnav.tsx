import { TeacherSectionLinks } from "@/components/teacher/workspace/TeacherWorkspaceUI";

export function AdminSubnav({
  active,
}: {
  active:
    | "hub"
    | "history"
    | "requests"
    | "traffic"
    | "leads"
    | "teachers"
    | "communications"
    | "students"
    | "guardians"
    | "packages"
    | "diagnostics"
    | "wke-library"
    | "training-discussions";
}) {
  const items = [
    { id: "hub" as const, href: "/teacher/admin", label: "Overview" },
    { id: "history" as const, href: "/teacher/admin/history", label: "History" },
    { id: "requests" as const, href: "/teacher/admin/requests", label: "Requests" },
    { id: "traffic" as const, href: "/teacher/admin/traffic", label: "Traffic" },
    { id: "leads" as const, href: "/teacher/admin/leads", label: "Leads" },
    { id: "teachers" as const, href: "/teacher/admin/teachers", label: "Teachers" },
    {
      id: "communications" as const,
      href: "/teacher/admin/communications",
      label: "Communications",
    },
    { id: "students" as const, href: "/teacher/admin/students", label: "Students" },
    { id: "guardians" as const, href: "/teacher/admin/guardians", label: "Guardians" },
    { id: "packages" as const, href: "/teacher/admin/packages", label: "Packages" },
    {
      id: "wke-library" as const,
      href: "/teacher/admin/wke-library",
      label: "WKE Library",
    },
    { id: "training-discussions" as const, href: "/teacher/admin/training-discussions", label: "Training discussions" },
    { id: "diagnostics" as const, href: "/teacher/admin/diagnostics", label: "Diagnostics" },
  ];

  return <TeacherSectionLinks label="Admin sections" items={items.map(item => ({ ...item, selected: active === item.id }))} />;
}
