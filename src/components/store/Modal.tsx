"use client";
import * as Dialog from "@radix-ui/react-dialog";
import { X } from "lucide-react";
import { Button } from "@/components/ui/button";
export function Modal({
  title,
  trigger,
  children,
  wide = false,
}: {
  title: string;
  trigger: React.ReactElement;
  children: React.ReactNode;
  wide?: boolean;
}) {
  return (
    <Dialog.Root>
      <Dialog.Trigger asChild>{trigger}</Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-40 bg-black/55" />
        <Dialog.Content
          aria-describedby={undefined}
          className={
            "fixed left-1/2 top-1/2 z-50 max-h-[92dvh] w-[92vw] -translate-1/2 overflow-auto bg-background p-5 sm:p-8 " +
            (wide ? "max-w-3xl" : "max-w-lg")
          }
        >
          <div className="mb-5 flex items-center justify-between gap-4">
            <Dialog.Title className="font-display text-3xl">
              {title}
            </Dialog.Title>
            <Dialog.Close asChild>
              <Button variant="ghost" size="icon" aria-label="Close">
                <X />
              </Button>
            </Dialog.Close>
          </div>
          {children}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
