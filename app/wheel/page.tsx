import type { Metadata } from "next";
import { StudioLoader } from "@/components/pot/studio-loader";

export const metadata: Metadata = {
  title: "Shape your own piece",
  description:
    "Shape clay on a turning wheel, dip it in two glazes, fire it and order a piece that nobody else has.",
};

export default function WheelPage() {
  return <StudioLoader />;
}
