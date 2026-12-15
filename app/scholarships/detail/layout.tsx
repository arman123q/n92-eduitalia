import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Scholarship Details — Study in Italy | N92 Edu-Italia",
  robots: { index: false, follow: true },
  alternates: { canonical: "https://n92-eduitalia.pages.dev/scholarships/" },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
