import type { Metadata } from "next";
import TreePlayground from "@/components/bonsai/tree-playground";

export const metadata: Metadata = {
  title: "Juniper workbench — Omar Alhait",
  description: "Explore, shape, and save a juniper tree object.",
};

export default function TreePlaygroundPage() {
  return <TreePlayground />;
}
