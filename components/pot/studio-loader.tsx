"use client";

import dynamic from "next/dynamic";

/** The studio reads the piece from the address, so it only runs in the browser. */
export const StudioLoader = dynamic(() => import("./studio"), {
  ssr: false,
  loading: () => (
    <div className="studio">
      <div className="studio-stage" />
      <div className="studio-panel" />
    </div>
  ),
});
