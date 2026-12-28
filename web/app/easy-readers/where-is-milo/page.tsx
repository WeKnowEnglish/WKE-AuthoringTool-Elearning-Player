import type { Metadata } from "next";
import { canonicalUrl } from "@/lib/seo/canonical";
import { robotsIndexFollow } from "@/lib/seo/robots-policy";

import { EasyReaderPlayer } from "@/components/easy-readers/EasyReaderPlayer";
import { bookTwo } from "@/content/easy-readers/book-2";

export const metadata: Metadata = {
  title: "Where Is Milo? — A1 Easy Reader",
  description: bookTwo.description,
  alternates: { canonical: canonicalUrl("/easy-readers/where-is-milo") },
  robots: robotsIndexFollow,
  openGraph: {
    url: canonicalUrl("/easy-readers/where-is-milo"),
    title: "Where Is Milo? — A1 Easy Reader",
    description: bookTwo.description,
    images: [
      {
        url: bookTwo.cover,
        width: 1086,
        height: 1448,
        alt: `Cover of ${bookTwo.title}`,
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Where Is Milo? — A1 Easy Reader",
    description: bookTwo.description,
    images: [bookTwo.cover],
  },
};

export default function WhereIsMiloReaderPage() {
  return <EasyReaderPlayer book={bookTwo} />;
}
