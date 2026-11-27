import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "DMCA Takedown",
  description: "Submit a DMCA copyright takedown request to EdCube.",
  alternates: { canonical: "/dmca" },
};

export default function DMCALayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
