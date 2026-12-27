import { GLAZES, type GlazeId } from "@/lib/pot/glazes";

/** Round samples of all glazes, one of them chosen. */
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
      <legend className="font-semibold">
        {legend}: <span className="font-normal">{chosen?.name ?? none}</span>
      </legend>
      <div className="mt-3 -ml-1 flex flex-wrap gap-[0.1875rem]">
        {none && (
          <Swatch
            name={legend}
            label={none}
            checked={value === null}
            onChange={() => onChange(null)}
          >
            <svg
              viewBox="0 0 36 36"
              className="size-7.5 rounded-full border border-[#8d9284]"
              aria-hidden
            >
              <path d="M7 29 29 7" stroke="#8d9284" strokeWidth="1.5" />
            </svg>
          </Swatch>
        )}
        {GLAZES.map(({ id, name, hex, thin, thick }) => (
          <Swatch
            key={id}
            name={legend}
            label={name}
            checked={id === value}
            onChange={() => onChange(id)}
          >
            <span
              aria-hidden
              className="size-7.5 rounded-full"
              style={{
                background: `radial-gradient(circle at 34% 28%, #ffffff70 0 7%, transparent 24%), radial-gradient(circle, ${hex} 58%, ${thick} 86%, ${thin} 97%)`,
              }}
            />
          </Swatch>
        ))}
      </div>
    </fieldset>
  );
}

function Swatch({
  name,
  label,
  checked,
  onChange,
  children,
}: {
  name: string;
  label: string;
  checked: boolean;
  onChange: () => void;
  children: React.ReactNode;
}) {
  return (
    <label
      title={label}
      className="grid size-10 cursor-pointer place-items-center rounded-full border-2 border-transparent has-checked:border-leaf has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-leaf"
    >
      <input
        type="radio"
        name={name}
        checked={checked}
        onChange={onChange}
        className="sr-only"
      />
      {children}
      <span className="sr-only">{label}</span>
    </label>
  );
}
