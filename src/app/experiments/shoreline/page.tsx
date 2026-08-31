import type { Metadata } from "next";
import ShorelineStudy from "@/components/shoreline/shoreline-study";

export const metadata: Metadata = {
  title: "Shoreline study — omar.fyi",
  description: "A code-rendered study of reeds, rain, water and distance.",
  robots: { index: false, follow: false },
};

export default function Page() {
  return <ShorelineStudy />;
}
