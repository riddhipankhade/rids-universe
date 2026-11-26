import type { Metadata } from "next";
import { DestinationView } from "@/components/interface/DestinationView";

export const metadata: Metadata = {
  title: "The Archive",
  description: "The past: memories, people & the moments that shaped me.",
};

export default function Page() {
  return <DestinationView id="archive" />;
}
