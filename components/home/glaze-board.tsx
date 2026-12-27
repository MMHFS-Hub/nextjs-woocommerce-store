"use client";

import Link from "next/link";
import { asset } from "@/lib/asset";
import { GLAZES } from "@/lib/pot/glazes";
import { Photo } from "../photo";

/** Eight glazes from close up. The one under the pointer opens. */
export function GlazeBoard() {
  return (
    <div className="glazes">
      {GLAZES.map(({ id, name, text }) => (
        <Link
          key={id}
          href={`/glazes/${id}/`}
          className="glaze -outline-offset-4"
          data-glaze={id}
        >
          <Photo
            src={asset(`/glazes/${id}`)}
            alt=""
            width={1000}
            height={1000}
          />
          <span className="glaze-text">
            <span className="name block">{name}</span>
            <span className="mt-1 block max-w-[17rem]" data-more>
              {text}
            </span>
          </span>
        </Link>
      ))}
    </div>
  );
}
