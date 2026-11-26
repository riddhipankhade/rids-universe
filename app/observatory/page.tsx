import type { Metadata } from "next";
import { DestinationView } from "@/components/interface/DestinationView";

export const metadata: Metadata = {
  title: "The Observatory",
  description: "The future: ideas, writing, questions & the unexplored.",
};

export default function Page() {
  return <DestinationView id="observatory" />;
}
