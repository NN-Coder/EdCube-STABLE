import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Games",
  description:
    "Browse and play free online browser games on EdCube, including 1v1.lol, Slope, Retro Bowl, Subway Surfers, Basket Random, and more.",
  alternates: { canonical: "/home" },
  openGraph: {
    title: "EdCube | Games",
    description:
      "Browse and play free online browser games on EdCube, including 1v1.lol, Slope, Retro Bowl, Subway Surfers, Basket Random, and more.",
    url: "/home",
  },
};

export default function HomeLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
