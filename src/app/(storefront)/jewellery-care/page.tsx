import { PageHeader } from "@/components/layout/page-header";
import { Container } from "@/components/ui/primitives";
import { Icon } from "@/components/ui/icon";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Jewellery Care",
  description: "How to keep your Mahika jewellery looking new.",
};

const TIPS = [
  {
    icon: "sparkles",
    title: "Last on, first off",
    body: "Put your jewellery on after perfume, lotion and hairspray, and take it off before anything else. Cosmetics are the fastest way to dull a finish.",
  },
  {
    icon: "shield",
    title: "Keep it dry",
    body: "Remove pieces before swimming, bathing or exercising. Chlorine and sweat both attack plating and can loosen stone settings over time.",
  },
  {
    icon: "gift",
    title: "Store separately",
    body: "Store each piece in its own pouch or compartment. Jewellery scratches jewellery — a shared box is the most common cause of damage we see.",
  },
  {
    icon: "heart",
    title: "Clean gently",
    body: "Wipe with a soft, dry cloth after each wear. Never use chemical cleaners or ultrasonic machines on kundan, polki or pearl — they will destroy the setting.",
  },
];

export default function JewelleryCarePage() {
  return (
    <>
      <PageHeader
        title="Jewellery Care"
        subtitle="A few habits that will keep your pieces looking the way they did on day one."
        crumbs={[{ href: "/jewellery-care", label: "Jewellery Care" }]}
      />

      <Container className="py-12">
        <ul className="mx-auto grid max-w-3xl grid-cols-1 gap-5 sm:grid-cols-2">
          {TIPS.map((tip) => (
            <li key={tip.title} className="flex flex-col gap-3 border border-line bg-beige-50 p-6">
              <span className="flex h-10 w-10 items-center justify-center rounded-full border border-gold-500/40">
                <Icon name={tip.icon} className="h-4 w-4 text-gold-600" />
              </span>
              <h2 className="text-lg text-green-900">{tip.title}</h2>
              <p className="text-xs leading-relaxed text-muted">{tip.body}</p>
            </li>
          ))}
        </ul>

        <p className="mx-auto mt-8 max-w-3xl border border-gold-500/30 bg-gold-500/8 px-5 py-4 text-xs leading-relaxed text-green-900">
          <strong className="font-medium">A note on kundan and polki:</strong> these
          are set with natural lac, not glue. Never soak them, and never use an
          ultrasonic cleaner — the lac softens and the stones will lift. A dry cloth
          is all they ever need.
        </p>
      </Container>
    </>
  );
}
