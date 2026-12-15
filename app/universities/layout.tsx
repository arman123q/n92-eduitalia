import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Italian Universities for Indian Students 2027-28 | N92 Edu-Italia",
  description:
    "Browse Italian public universities for Indian students: English-taught Bachelor's and Master's programmes, cities, tuition notes and official links — verified by N92 Edu-Italia.",
  alternates: { canonical: "https://n92-eduitalia.pages.dev/universities/" },
  openGraph: {
    title: "Italian Universities for Indian Students 2027-28 | N92 Edu-Italia",
    description:
      "Browse Italian public universities for Indian students: English-taught Bachelor's and Master's programmes, cities, tuition notes and official links — verified by N92 Edu-Italia.",
    url: "https://n92-eduitalia.pages.dev/universities/",
    type: "website",
  },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
