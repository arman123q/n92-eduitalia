import seed from "@/data/seed.json";
import CourseDetail from "@/components/CourseDetail";

export const dynamicParams = false;

import type { Metadata } from "next";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const record = (seed.courses as { slug: string; name: string }[]).find((r) => r.slug === slug);
  const name = record?.name ?? "Course in Italy";
  return {
    title: `${name} — Course in Italy | N92 Edu-Italia`,
    description: `${name}: Programme details, tuition, requirements and official links for Indian students, from N92 Edu-Italia.`,
    alternates: { canonical: `https://n92-eduitalia.pages.dev/courses/${slug}/` },
  };
}

export function generateStaticParams() {
  return (seed.courses as { slug: string }[]).map((r) => ({ slug: r.slug }));
}

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return <CourseDetail slug={slug} />;
}
