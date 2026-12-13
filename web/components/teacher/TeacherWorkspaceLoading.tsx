export function TeacherWorkspaceLoading({
  title,
  cards = false,
}: {
  title: string;
  cards?: boolean;
}) {
  return (
    <main
      aria-busy="true"
      aria-label={`Loading ${title.toLowerCase()}`}
      className="mx-auto w-full max-w-6xl space-y-4 px-4 py-5 sm:px-6 sm:py-7"
    >
      <h1 className="text-2xl font-bold text-stone-900">{title}</h1>
      <p role="status" className="text-sm text-stone-500">
        Loading your workspace…
      </p>
      <div
        aria-hidden="true"
        className="h-10 animate-pulse rounded-xl bg-stone-100"
      />
      <div
        aria-hidden="true"
        className={
          cards ? "grid gap-3 sm:grid-cols-2 lg:grid-cols-3" : "space-y-3"
        }
      >
        {[1, 2, 3].map((item) => (
          <div
            key={item}
            className={`animate-pulse rounded-2xl border border-stone-100 bg-white ${cards ? "h-40" : "h-20"}`}
          />
        ))}
      </div>
    </main>
  );
}
