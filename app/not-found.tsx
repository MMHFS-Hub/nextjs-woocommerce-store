import Link from "next/link";

export default function NotFound() {
  return (
    <div className="page py-24">
      <h1 className="text-4xl lg:text-5xl">This page does not exist</h1>
      <p className="mt-4 text-lg">
        The link may be old, or the piece sold out.
      </p>
      <Link href="/" className="button mt-8">
        Back to the shop
      </Link>
    </div>
  );
}
