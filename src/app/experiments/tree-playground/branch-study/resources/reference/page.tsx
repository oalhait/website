import type { Metadata } from "next";
import ResourceReferenceStudy from "@/components/bonsai/resource-reference-study";

export const metadata: Metadata = {
  title: "Does the structure match? — California juniper",
  description:
    "Compare generated shoot dimensions and lateral arrangements with California juniper evidence.",
};

export default function ResourceReferencePage() {
  return <ResourceReferenceStudy />;
}
