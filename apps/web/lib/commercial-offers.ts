export const CONTACT_EMAIL = "tony@zturnsgo.com";
export const ZTURNS_BASE_URL = "https://zturnsgo.com";

export type UtmMedium = "pricing" | "report" | "home" | "account" | "level";

export function waffoPackUrl(medium: UtmMedium): string {
  return `${ZTURNS_BASE_URL}/pricing?pack=hsk-prep-pack&utm_source=hsk-prep&utm_medium=${medium}`;
}

export function zturnsOfferUrl(
  offer: "business-chinese-lesson" | "corporate-briefing" | "trial-loss-audit",
  medium: UtmMedium,
): string {
  return `${ZTURNS_BASE_URL}/pricing?offer=${offer}&utm_source=hsk-prep&utm_medium=${medium}`;
}

export type ZturnsOffer = {
  id: "business-chinese-lesson" | "corporate-briefing" | "trial-loss-audit";
  badge: string;
  title: string;
  price: string;
  billing: string;
  paymentRail: string;
  summary: string;
  deliverables: string[];
  ctaLabel: string;
};

export const ZTURNS_TOP_OFFERS: readonly ZturnsOffer[] = [
  {
    id: "business-chinese-lesson",
    badge: "Top 1 · 1v1 Coaching",
    title: "Business Chinese Scenario Lesson",
    price: "$119",
    billing: "/ 1v1 session",
    paymentRail: "Wise / Stripe via Z-Turns (non-Waffo)",
    summary:
      "Targeted 1v1 diagnostic & high-stakes workplace scenario coaching tailored from your HSK mock report and speaking/writing gaps.",
    deliverables: [
      "60-minute 1v1 live diagnostic & scenario roleplay",
      "Personalized HSK & workplace error breakdown",
      "Actionable 14-day speaking + writing drill plan",
    ],
    ctaLabel: "Book $119 1v1 Lesson on Z-Turns →",
  },
  {
    id: "corporate-briefing",
    badge: "Top 2 · Executive Team",
    title: "Corporate Briefing",
    price: "$490",
    billing: "/ briefing",
    paymentRail: "Wise / Stripe via Z-Turns (non-Waffo)",
    summary:
      "Executive China communication & cross-border briefing for leadership teams preparing for client meetings, partnerships, or market entry.",
    deliverables: [
      "Custom executive language & business-context briefing",
      "Meeting terminology glossary + key negotiation scripts",
      "Follow-up Q&A memo for leadership and stakeholders",
    ],
    ctaLabel: "Reserve $490 Corporate Briefing →",
  },
  {
    id: "trial-loss-audit",
    badge: "Top 3 · Language Schools",
    title: "Language School Adult Trial-Loss Audit",
    price: "$79",
    billing: "/ diagnostic audit",
    paymentRail: "Wise / Stripe via Z-Turns (non-Waffo)",
    summary:
      "Pinpoint why adult Chinese learners drop off after trial classes—with concrete placement, HSK assessment, and follow-up fixes.",
    deliverables: [
      "Trial funnel & placement-test friction teardown",
      "Adult learner retention & curriculum alignment rubric",
      "Written conversion action plan delivered in 48 hours",
    ],
    ctaLabel: "Order $79 Trial-Loss Audit →",
  },
];
