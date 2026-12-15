import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Student Login — N92 Edu-Italia Student Portal",
  description:
    "Log in to the N92 Edu-Italia student portal to track your Italy applications, documents, deadlines and messages.",
  alternates: { canonical: "https://n92-eduitalia.pages.dev/student/login/" },
  openGraph: {
    title: "Student Login — N92 Edu-Italia Student Portal",
    description:
      "Log in to the N92 Edu-Italia student portal to track your Italy applications, documents, deadlines and messages.",
    url: "https://n92-eduitalia.pages.dev/student/login/",
    type: "website",
  },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
