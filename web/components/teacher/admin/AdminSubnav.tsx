import Link from "next/link";

export function AdminSubnav({
  active,
}: {
  active:
    | "hub"
    | "history"
    | "requests"
    | "traffic"
    | "teachers"
    | "communications"
    | "students"
    | "guardians"
    | "packages"
    | "diagnostics"
    | "wke-library"
    | "publishing";
}) {
  const items = [
    { id: "hub" as const, href: "/teacher/admin", label: "Overview" },
    { id: "publishing" as const, href: "/teacher/admin/publishing", label: "Publishing" },
    { id: "history" as const, href: "/teacher/admin/history", label: "History" },
    { id: "requests" as const, href: "/teacher/admin/requests", label: "Requests" },
    { id: "traffic" as const, href: "/teacher/admin/traffic", label: "Traffic" },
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
    { id: "diagnostics" as const, href: "/teacher/admin/diagnostics", label: "Diagnostics" },
  ];

  return (
    <nav className="flex flex-wrap gap-1.5" aria-label="Admin sections">
      {items.map((item) => {
        const selected = active === item.id;
        return (
          <Link
            key={item.id}
            href={item.href}
            className={`rounded-lg px-3 py-1.5 text-sm font-semibold ${
              selected
                ? "bg-neutral-900 text-white"
                : "border border-neutral-300 bg-white text-neutral-700 hover:bg-neutral-50"
            }`}
            aria-current={selected ? "page" : undefined}
          >
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
