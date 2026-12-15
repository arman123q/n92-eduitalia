import seed from "@/data/seed.json";
import UniversityDetail from "@/components/UniversityDetail";

export const dynamicParams = false;

import type { Metadata } from "next";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const record = (seed.universities as { slug: string; name: string }[]).find((r) => r.slug === slug);
  const name = record?.name ?? "Study in Italy";
  return {
    title: `${name} — Study in Italy | N92 Edu-Italia`,
    description: `${name}: Admission, English-taught programmes, tuition and scholarship guidance for Indian students, from N92 Edu-Italia.`,
    alternates: { canonical: `https://n92-eduitalia.pages.dev/universities/${slug}/` },
  };
}

export function generateStaticParams() {
  return (seed.universities as { slug: string }[]).map((r) => ({ slug: r.slug }));
}

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return <UniversityDetail slug={slug} />;
}
