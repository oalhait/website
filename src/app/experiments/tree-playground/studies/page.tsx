import type { Metadata } from "next";
import JuniperStudies from "@/components/bonsai/juniper-studies-gallery";
export const metadata: Metadata = {
  title: "Five junipers — formation studies",
  description:
    "Five distinct, editable juniper specimens generated from the tree object.",
};
export default function StudiesPage() {
  return <JuniperStudies />;
}
