import { Help, Questions } from "@/components/store/Help";
import { pageMeta } from "@/lib/seo";

const title = "Frequently asked questions",
  description = "A quick guide to shopping at Fabrique.";
export const metadata = pageMeta("/faq", title, description);
export default function Page() {
  return (
    <Help title={title} description={description}>
      <Questions />
    </Help>
  );
}
