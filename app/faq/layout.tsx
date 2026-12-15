import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Study in Italy FAQs for Indian Students & Parents | N92 Edu-Italia",
  description:
    "Answers on studying in Italy: IELTS and MOI, DSU scholarships, tuition fees, Universitaly pre-enrolment, student visa and living costs for Indian students.",
  alternates: { canonical: "https://n92-eduitalia.pages.dev/faq/" },
  openGraph: {
    title: "Study in Italy FAQs for Indian Students & Parents | N92 Edu-Italia",
    description:
      "Answers on studying in Italy: IELTS and MOI, DSU scholarships, tuition fees, Universitaly pre-enrolment, student visa and living costs for Indian students.",
    url: "https://n92-eduitalia.pages.dev/faq/",
    type: "website",
  },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
