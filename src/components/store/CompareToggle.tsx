"use client";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Columns2 } from "lucide-react";
import { useDiscovery } from "@/store/discovery";
import { toast } from "sonner";
export function CompareToggle({ id, name }: { id: string; name: string }) {
  const router = useRouter();
  const ids = useDiscovery((s) => s.compared),
    toggle = useDiscovery((s) => s.toggle);
  const selected = ids.includes(id);
  return (
    <div className="mt-2 flex flex-wrap items-center gap-x-3 text-xs">
      <button
        type="button"
        className="inline-flex min-h-11 items-center gap-1 underline-offset-4 hover:underline text-muted-foreground aria-pressed:text-accent"
        aria-label={"Compare " + name}
        aria-pressed={selected}
        onClick={() => {
          if (!selected && ids.length >= 4)
            return toast("Remove a piece before comparing another.", {
              action: {
                label: "View",
                onClick: () => router.push("/compare"),
              },
            });
          toggle(id);
        }}
      >
        <Columns2 size={14} />
        {selected ? "Selected" : "Compare"}
      </button>
      {selected && (
        <Link className="underline" href="/compare">
          Compare ({ids.length})
        </Link>
      )}
    </div>
  );
}
