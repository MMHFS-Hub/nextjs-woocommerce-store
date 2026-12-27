import Link from "next/link";
import { edge } from "@/lib/edge";

export default function NotFound() {
  return (
    <div className="page flex flex-1 flex-col items-start bg-wall pt-(--block) pb-[calc(var(--block)*2)] text-on">
      <h1 className="display" style={edge("This")}>
        This page broke
      </h1>
      <p className="lead mt-5 max-w-[26rem]">
        It happens with stoneware too. The link may be old, or the piece is
        gone.
      </p>
      <Link href="/shop/all/" className="button button-light mt-7">
        Go to the shop
      </Link>
    </div>
  );
}
