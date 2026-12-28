import type { Metadata } from "next";
import { canonicalUrl } from "@/lib/seo/canonical";
import { robotsIndexFollow } from "@/lib/seo/robots-policy";
import { EasyReaderPlayer } from "@/components/easy-readers/EasyReaderPlayer";
import { bookOne } from "@/content/easy-readers/book-1";

export const metadata: Metadata = {
  title: "The New Student — A1 Easy Reader",
  description: bookOne.description,
  alternates: { canonical: canonicalUrl("/easy-readers/the-new-student") },
  robots: robotsIndexFollow,
  openGraph: {
    url: canonicalUrl("/easy-readers/the-new-student"),
    title: "The New Student — A1 Easy Reader",
    description: bookOne.description,
    images: [
      {
        url: bookOne.cover,
        width: 1086,
        height: 1448,
        alt: `Cover of ${bookOne.title}`,
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "The New Student — A1 Easy Reader",
    description: bookOne.description,
    images: [bookOne.cover],
  },
};

export default function TheNewStudentReaderPage() {
  return <EasyReaderPlayer book={bookOne} />;
}
