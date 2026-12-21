export type Campaign = {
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
    label: "Collection No. 01",
    title: "The Coastal Edit",
    text: "Light layers and soft knits for the sea breeze.",
    image: "/hero/coastal.webp",
    alt: "A belted camel trench and ivory knit on the cliffs above the sea",
    focus: "76% top",
    cta: "Shop the edit",
    collection: "coastal",
  },
  {
    label: "Collection No. 02",
    title: "Summer Linen",
    text: "Open collars and airy linen for the hottest days.",
    image: "/hero/linen.webp",
    alt: "A natural linen shirt worn open over a white vest",
    focus: "73% top",
    cta: "Shop linen",
    href: "/search?q=linen",
  },
  {
    label: "Collection No. 03",
    title: "Urban Tailoring",
    text: "Soft shoulders and clean lines, from desk to dinner.",
    image: "/hero/tailoring.webp",
    alt: "A charcoal suit with a crisp white shirt against pale stone",
    focus: "73% top",
    cta: "Shop blazers",
    href: "/search?q=blazer",
  },
  {
    label: "Collection No. 04",
    title: "Festive Ethnic Edit",
    text: "Deep colours and gold accents for evenings together.",
    image: "/hero/festive.webp",
    alt: "A deep wine silk sari with a woven gold border",
    focus: "73% top",
    cta: "Explore accessories",
    href: "/category/accessories",
  },
];
