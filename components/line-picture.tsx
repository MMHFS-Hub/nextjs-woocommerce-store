import type { Pot } from "@/lib/pot/pot";
import { Photo } from "./photo";
import { PotDrawing } from "./pot/drawing";

/** The picture of a piece in a cart. A customer's own piece has no photo, so it is drawn. */
export function LinePicture({
  name,
  image,
  own,
}: {
  name: string;
  image: string;
  own?: Pot;
}) {
  if (own) return <PotDrawing pot={own} label={name} />;
  return (
    <Photo
      src={image}
      alt={name}
      width={256}
      height={256}
      className="aspect-square w-full bg-(--face) object-cover"
    />
  );
}
