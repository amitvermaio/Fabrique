"use client";
import * as Dialog from "@radix-ui/react-dialog";
import { ArrowUpRight, X } from "lucide-react";
import { Button } from "@/components/ui/button";

export const stories = {
  Collection: {
    title: "The Coastal Edit",
    text: "A camel trench sets the tone. Turn up the collar against the wind, layer it over an ivory ribbed knit and finish with a straight, wide trouser. The palette follows the shoreline from warm sand to slate blue.",
  },
  Materials: {
    title: "Texture and drape",
    text: "Dense cotton gabardine holds the shape of the trench collar. A loose rib knit underneath softens the line at the neck. Together they give this edit its mix of structure and movement.",
  },
  "Our story": {
    title: "About Fabrique",
    text: "Fabrique begins with the fabric. Each collection starts with a small palette and a handful of textures, then builds a wardrobe around how those pieces feel and move together.",
  },
};

export function Story({
  name,
  featured = false,
}: {
  name: keyof typeof stories;
  featured?: boolean;
}) {
  const story = stories[name];
  return (
    <Dialog.Root>
      <Dialog.Trigger asChild>
        {featured ? (
          <Button className="h-13 gap-6 bg-ink px-7 text-white hover:bg-slate-700 hover:text-white">
            Explore the edit <ArrowUpRight aria-hidden />
          </Button>
        ) : (
          <Button variant="link" size="link">
            {name}
          </Button>
        )}
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-40 bg-black/40" />
        <Dialog.Content className="fixed left-1/2 top-1/2 z-50 max-h-[90dvh] w-[min(92vw,32rem)] -translate-1/2 overflow-auto rounded-md bg-background p-8 shadow-xl sm:p-12">
          <Dialog.Title className="pr-5 font-display text-4xl">
            {story.title}
          </Dialog.Title>
          <Dialog.Description className="mt-5 leading-7 text-muted-foreground">
            {story.text}
          </Dialog.Description>
          <Dialog.Close asChild>
            <Button
              size="icon"
              variant="ghost"
              className="absolute right-2 top-2"
              aria-label="Close"
            >
              <X />
            </Button>
          </Dialog.Close>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
