import type { Metadata } from "next";
import { edge } from "@/lib/edge";
import { CARE, DELIVERY_FACTS, QUESTIONS, RETURNS } from "@/lib/help";

export const metadata: Metadata = {
  title: "Help",
  description: "Care, delivery, returns and answers to common questions.",
};

const PARTS = [
  { id: "care", name: "Care", list: CARE },
  { id: "delivery", name: "Delivery", list: DELIVERY_FACTS },
  { id: "returns", name: "Returns", list: RETURNS },
  { id: "questions", name: "Questions", list: QUESTIONS },
];

export default function HelpPage() {
  return (
    <div className="page pb-(--block)">
      <h1 className="title py-(--block)" style={edge("Help")}>
        Help
      </h1>
      {PARTS.map(({ id, name, list }) => (
        <section
          key={id}
          id={id}
          className="grid gap-x-10 gap-y-3 border-t border-ink py-6 lg:grid-cols-[1fr_3fr]"
        >
          <h2 className="text-2xl font-[520] tracking-[-0.02em]">{name}</h2>
          <dl className="grid gap-x-10 gap-y-5 sm:grid-cols-2">
            {list.map((fact) => (
              <div key={fact.name}>
                <dt className="font-semibold">{fact.name}</dt>
                <dd className="mt-0.5 max-w-[34rem]">{fact.text}</dd>
              </div>
            ))}
          </dl>
        </section>
      ))}
    </div>
  );
}
