"use client";

import { useEffect } from "react";
import { dip } from "@/lib/glaze-store";
import type { GlazeId } from "@/lib/pot/glazes";

/** Gives the whole shop the glaze of the page that is open. */
export function DipPage({ glaze }: { glaze?: GlazeId }) {
  useEffect(() => {
    if (glaze) dip(glaze);
  }, [glaze]);

  return null;
}
