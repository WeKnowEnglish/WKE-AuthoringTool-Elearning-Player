"use client";

import { useId, useRef, useState, type FormEvent } from "react";
import { contactLabels, type ContactPlacement, type ContactPurpose } from "@/lib/leads/contact-purpose";
import type { ClassFormat, LessonMinutes } from "@/lib/marketing/parent-quote";
import { useClientHydrated } from "@/lib/react/use-client-hydrated";

const vietnameseParentLabels = {
  title: "Hỏi về lớp tiếng Anh online",
  summary: "Cha mẹ hoặc người giám hộ đã đủ 18 tuổi có thể gửi yêu cầu để nhận một lần phản hồi về lớp học.",
  consent: "Tôi đã đủ 18 tuổi và đồng ý nhận phản hồi về lớp tiếng Anh qua địa chỉ email này.",
};

export function AdultContactForm({ purpose, placement, locale = "en", prominent = false, inline = false, quote }: {
  purpose: ContactPurpose;
  placement: Exclude<ContactPlacement, "resource_unlock">;
  locale?: "en" | "vi";
  prominent?: boolean;
  inline?: boolean;
  quote?: { format: ClassFormat; minutes: LessonMinutes };
}) {
  const id = useId();
  const hydrated = useClientHydrated();
  const localized = locale === "vi" && purpose === "parent_classes";
  const label = localized ? vietnameseParentLabels : contactLabels[purpose];
  const errorMessage = localized ? "Chưa gửi được yêu cầu. Vui lòng thử lại." : "Your request could not be saved. Please try again.";
  const pending = useRef(false);
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState<"idle" | "success" | "error">("idle");
  const [message, setMessage] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending.current) return;
    const form = event.currentTarget;
    const data = new FormData(form);
    pending.current = true;
    setLoading(true);
    setStatus("idle");
    setMessage("");
    try {
      const response = await fetch("/api/leads/contact", {
        method: "POST",
        credentials: "same-origin",
        cache: "no-store",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: data.get("email"),
          purpose,
          placement,
          consent: data.get("consent") === "yes",
          website: data.get("website") ?? "",
          ...(quote && purpose === "parent_classes" && placement === "families" ? { quote } : {}),
        }),
      });
      const result = await response.json() as { ok?: boolean; error?: string };
      if (!response.ok || !result.ok) {
        setStatus("error");
        setMessage(localized ? errorMessage : result.error ?? errorMessage);
        return;
      }
      form.reset();
      setStatus("success");
      setMessage(localized ? "Chúng tôi đã nhận được yêu cầu của bạn. Không có tài khoản nào được tạo." : "We received your request. No account was created.");
    } catch {
      setStatus("error");
      setMessage(errorMessage);
    } finally {
      pending.current = false;
      setLoading(false);
    }
  }

  const form = (
    <form aria-label={label.title} onSubmit={submit} method="post" className={inline ? "not-prose w-full" : "mb-3 rounded-xl border border-[#d8e0df] bg-white p-4"}>
      <p className="text-sm leading-relaxed text-[#526876]">{label.summary} {localized ? "Không cần tạo tài khoản hay đăng ký nhận bản tin." : "No account or mailing-list subscription is required."}</p>
      <label htmlFor={`${id}-email`} className="mt-3 block text-sm font-bold">{localized ? "Địa chỉ email của bạn" : "Your email address"}</label>
      <input id={`${id}-email`} name="email" type="email" autoComplete="email" required maxLength={254} disabled={!hydrated || loading} className="mt-1 min-h-11 w-full rounded-lg border border-[#b4c6cf] bg-white px-3 py-2 text-base focus-visible:outline-2 focus-visible:outline-[#236580]" />
      <div hidden aria-hidden="true">
        <label htmlFor={`${id}-website`}>Website</label><input id={`${id}-website`} name="website" type="text" tabIndex={-1} autoComplete="off" />
      </div>
      <label className="mt-3 flex min-h-11 items-start gap-2 text-sm leading-relaxed text-[#385367]">
        <input name="consent" type="checkbox" value="yes" required disabled={!hydrated || loading} className="mt-1 size-5 shrink-0 accent-[#226784]" />
        <span>{label.consent} <a href="/privacy" className="font-semibold underline">{localized ? "Chính sách bảo mật (tiếng Anh)" : "Privacy policy"}</a>.</span>
      </label>
      <button type="submit" disabled={!hydrated || loading} className="mt-3 inline-flex min-h-11 w-full items-center justify-center rounded-lg bg-[#226784] px-4 py-2 text-sm font-bold text-white hover:bg-[#19536c] disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#236580] sm:w-auto">{loading ? (localized ? "Đang gửi..." : "Saving…") : (localized ? "Gửi yêu cầu tư vấn" : "Send contact request")}</button>
      {status !== "idle" && <p role={status === "error" ? "alert" : "status"} className={`mt-3 text-sm font-semibold ${status === "error" ? "text-red-800" : "text-[#205b50]"}`}>{message}</p>}
    </form>
  );
  if (inline) return form;
  return <details className="not-prose w-full max-w-lg text-[#17354a]" lang={localized ? "vi" : undefined}>
    <summary className={prominent ? "min-h-12 cursor-pointer rounded-xl bg-[#226784] px-5 py-3 text-sm font-bold text-white hover:bg-[#19536c] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#236580] sm:w-fit sm:text-base" : "min-h-11 cursor-pointer rounded-sm py-2 text-sm font-bold text-[#205b78] underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-[#236580]"}>{label.title}</summary>
    {form}
  </details>;
}
