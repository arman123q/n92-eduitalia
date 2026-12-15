import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Scholarships in Italy for Indian Students — DSU & Merit | N92 Edu-Italia",
  description:
    "Fully-funded DSU regional scholarships, university merit awards and fee reductions in Italy for Indian students: amounts, eligibility and how to apply.",
  alternates: { canonical: "https://n92-eduitalia.pages.dev/scholarships/" },
  openGraph: {
    title: "Scholarships in Italy for Indian Students — DSU & Merit | N92 Edu-Italia",
    description:
      "Fully-funded DSU regional scholarships, university merit awards and fee reductions in Italy for Indian students: amounts, eligibility and how to apply.",
    url: "https://n92-eduitalia.pages.dev/scholarships/",
    type: "website",
  },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
