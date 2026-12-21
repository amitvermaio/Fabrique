import { Help } from "@/components/store/Help";
import { pageMeta } from "@/lib/seo";
import Link from "next/link";

const title = "Size guide",
  description =
    "Approximate body measurements in centimetres. Check individual product details for fit and cut.";
export const metadata = pageMeta("/size-guide", title, description);
export default function Page() {
  return (
    <Help title={title} description={description}>
      <h2>How to measure</h2>
      <p>
        Keep the tape level. Measure around the fullest part of your chest and
        around your natural waist. If you are between sizes, choose the larger
        size for a relaxed fit.
      </p>
      {["Women", "Men"].map((group, j) => (
        <table key={group} className="my-7 w-full text-left">
          <caption className="mb-3 text-left font-display text-3xl">
            {group}
          </caption>
          <thead>
            <tr>
              <th>Size</th>
              <th>Chest</th>
              <th>Waist</th>
            </tr>
          </thead>
          <tbody>
            {["XS", "S", "M", "L", "XL", "XXL"].map((s, i) => {
              const base = 78 + 6 * j + 6 * i;
              return (
                <tr className="border-t" key={s}>
                  <th className="py-2">{s}</th>
                  <td>
                    {base}–{base + 6}
                  </td>
                  <td>
                    {base - 14}–{base - 8}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      ))}
      <h2>Kids & accessories</h2>
      <p>
        Y indicates age in years. Size up for room to grow. For one-size
        accessories, check the closure and dimensions in the product details.{" "}
        <Link href="/contact">Ask us about fit</Link>.
      </p>
    </Help>
  );
}
