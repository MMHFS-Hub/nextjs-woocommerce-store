import { FREE_DELIVERY_FROM, DELIVERY } from "./cart";
import { formatMoney } from "./money";

type Fact = { name: string; text: string };

export const CARE: Fact[] = [
  { name: "Dishwasher", text: "Yes, every piece. The glaze does not fade." },
  {
    name: "Microwave",
    text: "Yes. Stoneware gets warm slowly and stays warm.",
  },
  {
    name: "Oven",
    text: "Up to 220\u00a0°C. Let the piece warm up together with the oven.",
  },
  {
    name: "Cutlery marks",
    text: "Rub them away with baking soda and a wet cloth.",
  },
];

export const DELIVERY_FACTS: Fact[] = [
  {
    name: "Price",
    text: `${formatMoney(DELIVERY)} for every order, and free from ${formatMoney(FREE_DELIVERY_FROM)}.`,
  },
  { name: "Time", text: "Pieces from the shop arrive in 3 to 5 working days." },
  {
    name: "Your own piece",
    text: "Clay dries slowly and is fired twice, so it takes about four weeks.",
  },
  { name: "Packing", text: "Paper and cardboard, without plastic." },
];

export const RETURNS: Fact[] = [
  {
    name: "30 days",
    text: "Send back any piece that has not been used, for the full price.",
  },
  {
    name: "Broken on the way",
    text: "Send a photo within 14 days, and a new one is on its way.",
  },
  {
    name: "Your own piece",
    text: "It is made for you alone, so it can only come back when it is damaged.",
  },
];

export const QUESTIONS: Fact[] = [
  {
    name: "Why does my piece look different from the photo?",
    text: "Glaze moves in the fire. The colour is the same, but where it runs and gathers is different on every piece.",
  },
  {
    name: "What are the small dark spots?",
    text: "Iron in the clay. In the fire it melts through the glaze.",
  },
  {
    name: "Why is the foot without glaze?",
    text: "Glaze turns into glass and would stick to the shelf of the kiln. The bare foot is smooth and does not scratch the table.",
  },
  {
    name: "Is this a real shop?",
    text: "No. Mitti is a made-up brand and this is a demo store. You can try everything, but no order is sent and no payment is taken.",
  },
];
