import { asset } from "@/lib/asset";
import { GLAZES, type GlazeId } from "@/lib/pot/glazes";
import { Photo } from "../photo";

/** The test tiles of all glazes, one of them chosen. */
export function Swatches({
  legend,
  value,
  onChange,
  none,
}: {
  legend: string;
  value: GlazeId | null;
  onChange: (value: GlazeId | null) => void;
  none?: string;
}) {
  const chosen = GLAZES.find(({ id }) => id === value);

  return (
    <fieldset>
      <legend className="mb-3">
        <span className="font-semibold">{legend}:</span> {chosen?.name ?? none}
      </legend>
      <div className="tests grid-cols-8!">
        {GLAZES.map(({ id, name }) => (
          <label key={id} title={name}>
            <input
              type="radio"
              name={legend}
              checked={id === value}
              onChange={() => onChange(id)}
              className="sr-only"
            />
            <Photo
              first
              src={asset(`/glazes/test-${id}`)}
              alt={name}
              width={156}
              height={216}
            />
            <span aria-hidden />
          </label>
        ))}
      </div>
      {none && (
        <label className="mt-3 flex w-fit cursor-pointer items-center gap-3">
          <input
            type="checkbox"
            className="size-5 accent-(--deep)"
            checked={value !== null}
            onChange={(event) =>
              onChange(event.target.checked ? "chalk" : null)
            }
          />
          Dip it a second time
        </label>
      )}
    </fieldset>
  );
}
