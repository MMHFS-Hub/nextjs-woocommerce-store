"use client";

import { useEffect, useRef } from "react";
import { show, usePanel, type Panel } from "@/lib/panels";

/** A panel over the page. The browser keeps the focus inside, and Escape closes it. */
export function PanelDialog({
  panel,
  name,
  className,
  children,
}: {
  panel: Panel;
  name: string;
  className: string;
  children: React.ReactNode;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const open = usePanel() === panel;

  useEffect(() => {
    const element = dialog.current;
    if (!element || element.open === open) return;
    if (open) element.showModal();
    else element.close();
  }, [open]);

  return (
    <dialog
      ref={dialog}
      aria-label={name}
      className={className}
      onClose={() => open && show(null)}
      onClick={(event) => event.target === event.currentTarget && show(null)}
    >
      {children}
    </dialog>
  );
}
