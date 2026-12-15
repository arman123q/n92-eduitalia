import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Refund Policy — N92 Edu-Italia Consultancy",
  description:
    "N92 Edu-Italia written refund policy: consultancy fee refund terms if your name does not come in the applicable selection process, explained clearly.",
  alternates: { canonical: "https://n92-eduitalia.pages.dev/refund-policy/" },
  openGraph: {
    title: "Refund Policy — N92 Edu-Italia Consultancy",
    description:
      "N92 Edu-Italia written refund policy: consultancy fee refund terms if your name does not come in the applicable selection process, explained clearly.",
    url: "https://n92-eduitalia.pages.dev/refund-policy/",
    type: "website",
  },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
