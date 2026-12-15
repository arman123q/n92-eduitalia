import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Student Reviews — N92 Edu-Italia Study in Italy",
  description:
    "Reviews and experiences from students guided by N92 Edu-Italia for admissions, scholarships and visas to study in Italy.",
  alternates: { canonical: "https://n92-eduitalia.pages.dev/reviews/" },
  openGraph: {
    title: "Student Reviews — N92 Edu-Italia Study in Italy",
    description:
      "Reviews and experiences from students guided by N92 Edu-Italia for admissions, scholarships and visas to study in Italy.",
    url: "https://n92-eduitalia.pages.dev/reviews/",
    type: "website",
  },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
