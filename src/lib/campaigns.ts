export type Campaign = {
  layout: "coast" | "split" | "city" | "occasion";
  tone: "sunlit" | "shadow";
  alignment: "left" | "right" | "center";
  action: "paper" | "ink" | "outline" | "line";
  label: string;
  title: string;
  text: string;
  image: `/hero/${string}.webp`;
  alt: string;
  focus: string;
  cta: string;
} & ({ collection: string } | { href: string });

export const campaigns: readonly Campaign[] = [
  {
    layout: "coast",
    tone: "shadow",
    alignment: "left",
    action: "paper",
    label: "Collection No. 01",
    title: "The Coastal Edit",
    text: "Light layers and soft knits for the sea breeze.",
    image: "/hero/dusk.webp",
    alt: "An ivory dress catches the sea breeze at dusk",
    focus: "76% top",
    cta: "Shop the edit",
    collection: "coastal",
  },
  {
    layout: "split",
    tone: "sunlit",
    alignment: "right",
    action: "ink",
    label: "Collection No. 02",
    title: "Summer Linen",
    text: "Open collars and airy linen for the hottest days.",
    image: "/hero/still-life.webp",
    alt: "Sage linen, sunglasses and a lemon on a sunlit table",
    focus: "31% center",
    cta: "Shop linen",
    href: "/search?q=linen",
  },
  {
    layout: "city",
    tone: "shadow",
    alignment: "right",
    action: "outline",
    label: "Collection No. 03",
    title: "Urban Tailoring",
    text: "Soft shoulders and clean lines, from desk to dinner.",
    image: "/hero/blue-hour.webp",
    alt: "A man in navy tailoring turns on a city street at blue hour",
    focus: "26% top",
    cta: "Shop blazers",
    href: "/search?q=blazer",
  },
  {
    layout: "occasion",
    tone: "shadow",
    alignment: "center",
    action: "line",
    label: "Collection No. 04",
    title: "Festive Ethnic Edit",
    text: "Deep colours and gold accents for evenings together.",
    image: "/hero/courtyard.webp",
    alt: "Two women in festive silk saris under sandstone arches",
    focus: "50% top",
    cta: "Explore accessories",
    href: "/category/accessories",
  },
];
