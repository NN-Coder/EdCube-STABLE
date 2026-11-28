import type { Metadata } from "next";
import { ProxyBrowser } from "@/components/proxy/ProxyBrowser";

export const metadata: Metadata = {
  title: "Proxy",
  description: "Access the EdCube web proxy.",
  alternates: { canonical: "/proxy" },
};

export default function ProxyPage() {
  return <ProxyBrowser />;
}
