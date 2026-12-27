import Link from "next/link";

export function EmptyCart() {
  return (
    <div className="mt-10 border-y border-line py-20">
      <p className="text-xl font-semibold">Your cart is empty</p>
      <p className="mt-2 text-muted">
        Pick a piece from the collection and it will wait for you here.
      </p>
      <Link href="/#collection" className="button mt-6">
        See the collection
      </Link>
    </div>
  );
}
