import type { Metadata } from "next";
import { DestinationView } from "@/components/interface/DestinationView";

export const metadata: Metadata = {
  title: "The Lab",
  description: "Who I'm becoming: AI/ML projects, engineering & research.",
};

export default function Page() {
  return <DestinationView id="lab" />;
}
