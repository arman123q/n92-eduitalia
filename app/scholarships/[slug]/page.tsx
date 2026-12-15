import seed from "@/data/seed.json";
import ScholarshipDetail from "@/components/ScholarshipDetail";

export const dynamicParams = false;

import type { Metadata } from "next";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const record = (seed.scholarships as { slug: string; name: string }[]).find((r) => r.slug === slug);
  const name = record?.name ?? "Scholarship in Italy";
  return {
    title: `${name} — Scholarship in Italy | N92 Edu-Italia`,
    description: `${name}: Benefits, eligibility, documents and how to apply — guidance for Indian students, from N92 Edu-Italia.`,
    alternates: { canonical: `https://n92-eduitalia.pages.dev/scholarships/${slug}/` },
  };
}

export function generateStaticParams() {
  return (seed.scholarships as { slug: string }[]).map((r) => ({ slug: r.slug }));
}

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return <ScholarshipDetail slug={slug} />;
}
