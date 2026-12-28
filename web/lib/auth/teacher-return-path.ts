import { TEACHER_DEFAULT_PATH } from "@/lib/auth/roles";

export const TEACHER_RETURN_PATH_HEADER = "x-wke-teacher-return-path";

function teacherReturnPath(value: string | null | undefined): string | null {
  if (
    !value ||
    !value.startsWith("/") ||
    value.startsWith("//") ||
    /[\\\r\n]/.test(value)
  )
    return null;
  try {
    const url = new URL(value, "https://wke.internal");
    if (url.origin !== "https://wke.internal" || /%2f|%5c/i.test(url.pathname))
      return null;
    if (url.pathname !== "/teacher" && !url.pathname.startsWith("/teacher/"))
      return null;
    // Router cache-busting belongs to the navigation request, not the saved destination.
    if (url.searchParams.has("_rsc")) url.searchParams.delete("_rsc");
    return url.pathname + url.search;
  } catch {
    return null;
  }
}

/** Replace any client-supplied value with the actual request path. Never an authority check. */
export function teacherForwardedHeaders(
  incoming: Headers,
  requestPath: string,
): Headers {
  const headers = new Headers(incoming);
  headers.delete(TEACHER_RETURN_PATH_HEADER);
  const path = teacherReturnPath(requestPath);
  if (path) headers.set(TEACHER_RETURN_PATH_HEADER, path);
  return headers;
}

export function teacherSignInHref(
  requestPath: string | null | undefined,
): string {
  return `/login?${new URLSearchParams({ portal: "teacher", next: teacherReturnPath(requestPath) ?? TEACHER_DEFAULT_PATH })}`;
}
