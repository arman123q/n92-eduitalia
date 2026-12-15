import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Contact N92 Edu-Italia — Free Study in Italy Consultation",
  description:
    "Talk to N92 Edu-Italia on WhatsApp for a free study-in-Italy consultation: university shortlisting, scholarships, documentation and visa guidance for Indian students.",
  alternates: { canonical: "https://n92-eduitalia.pages.dev/contact/" },
  openGraph: {
    title: "Contact N92 Edu-Italia — Free Study in Italy Consultation",
    description:
      "Talk to N92 Edu-Italia on WhatsApp for a free study-in-Italy consultation: university shortlisting, scholarships, documentation and visa guidance for Indian students.",
    url: "https://n92-eduitalia.pages.dev/contact/",
    type: "website",
  },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
