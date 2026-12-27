import type { Metadata } from "next";
import { GlazeBoard } from "@/components/home/glaze-board";
import { edge } from "@/lib/edge";

export const metadata: Metadata = {
  title: "Eight glazes",
  description:
    "Chalk, olive, ink, rust, sage, straw, sea and petal: the glazes of Mitti from close up.",
};

export default function GlazesPage() {
  return (
    <>
      <div className="head">
        <h1 className="title" style={edge("Eight")}>
          Eight glazes
        </h1>
        <p className="lead max-w-[26rem] text-muted">
          Every glaze is ground stone, ash and metal. In the fire it melts into
          glass, and only then it shows its colour.
        </p>
      </div>
      <GlazeBoard />
    </>
  );
}
