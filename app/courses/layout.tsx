import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "English-Taught Courses in Italy for Indian Students | N92 Edu-Italia",
  description:
    "English-taught Bachelor's, Master's and PhD courses in Italy for Indian students — compare universities, fees and programme details with official links.",
  alternates: { canonical: "https://n92-eduitalia.pages.dev/courses/" },
  openGraph: {
    title: "English-Taught Courses in Italy for Indian Students | N92 Edu-Italia",
    description:
      "English-taught Bachelor's, Master's and PhD courses in Italy for Indian students — compare universities, fees and programme details with official links.",
    url: "https://n92-eduitalia.pages.dev/courses/",
    type: "website",
  },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
