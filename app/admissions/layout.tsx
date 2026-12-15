import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Italy University Admission Deadlines 2027-28 | N92 Edu-Italia",
  description:
    "Live admission rounds and application deadlines for Italian universities 2027-28 — open, closing soon and upcoming calls for Indian students, verified against official sources.",
  alternates: { canonical: "https://n92-eduitalia.pages.dev/admissions/" },
  openGraph: {
    title: "Italy University Admission Deadlines 2027-28 | N92 Edu-Italia",
    description:
      "Live admission rounds and application deadlines for Italian universities 2027-28 — open, closing soon and upcoming calls for Indian students, verified against official sources.",
    url: "https://n92-eduitalia.pages.dev/admissions/",
    type: "website",
  },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
