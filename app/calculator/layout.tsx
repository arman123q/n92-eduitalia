import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Cost of Studying in Italy Calculator — Tuition & Living | N92 Edu-Italia",
  description:
    "Estimate tuition and living costs for studying in Italy in euros and rupees — accommodation, food, transport and first-year expenses for Indian students.",
  alternates: { canonical: "https://n92-eduitalia.pages.dev/calculator/" },
  openGraph: {
    title: "Cost of Studying in Italy Calculator — Tuition & Living | N92 Edu-Italia",
    description:
      "Estimate tuition and living costs for studying in Italy in euros and rupees — accommodation, food, transport and first-year expenses for Indian students.",
    url: "https://n92-eduitalia.pages.dev/calculator/",
    type: "website",
  },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
