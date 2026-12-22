"use client";

import Image, { type ImageProps } from "next/image";
import { useState, type ReactNode } from "react";
import { ImageFrame, type ImageState } from "./ImageFrame";
import type { Product } from "@/lib/catalog";

type Crop = { kind: "catalog" | "journal" | "department"; index: number };
type Props = Pick<
  ImageProps,
  | "alt"
  | "sizes"
  | "className"
  | "style"
  | "preload"
  | "fetchPriority"
  | "loading"
  | "unoptimized"
> & {
  src?: string | null;
  crop?: Crop;
  retrySrc?: string;
  onSettled?: () => void;
};

// Keep sheet offsets inside the photo layer so the monogram always fills one tile.
function Sheet({ crop, children }: { crop: Crop; children: ReactNode }) {
  const { kind, index } = crop;
  const columns = kind === "journal" ? 3 : 5;
  const column = index % columns;
  const row = Math.floor(index / columns);
  const cell = (
    <span
      className="absolute h-[200%]"
      style={{
        width: columns * 100 + "%",
        left: -column * 100 + "%",
        top: -row * 100 + "%",
        ...(kind === "journal" && {
          transform: "scale(1.015)",
          transformOrigin: column * 50 + "% " + row * 100 + "%",
        }),
      }}
    >
      {children}
    </span>
  );
  if (kind === "journal") return cell;
  return (
    <span className="absolute inset-0 grid place-items-center bg-[#eae6e1]">
      <span
        className={
          kind === "department"
            ? "relative aspect-[4/5] h-full overflow-hidden"
            : "relative aspect-[4/5] w-[min(100cqw,80cqh)] overflow-hidden"
        }
      >
        {cell}
      </span>
    </span>
  );
}

export function CatalogImage(props: Props) {
  const { src, crop, retrySrc } = props;
  return (
    <ImageRequest
      key={JSON.stringify([src, crop?.kind, crop?.index, retrySrc])}
      {...props}
    />
  );
}

function ImageRequest({
  src,
  crop,
  retrySrc,
  onSettled,
  alt,
  ...props
}: Props) {
  const [state, setState] = useState<ImageState>("loading");
  const [retry, setRetry] = useState(false);
  const source = retry ? retrySrc : src?.trim();
  if (!source || state === "error") return <ImageFrame state="error" />;
  const photo = (
    <Image
      {...props}
      key={source}
      src={source}
      alt={alt}
      fill
      onLoad={() => {
        setState("loaded");
        onSettled?.();
      }}
      onError={() => {
        if (!retry && retrySrc && retrySrc !== source) {
          setState("loading");
          setRetry(true);
          return;
        }
        setState("error");
        onSettled?.();
      }}
    />
  );
  return (
    <ImageFrame state={state}>
      {crop && !retry ? <Sheet crop={crop}>{photo}</Sheet> : photo}
    </ImageFrame>
  );
}

export function ProductPhoto({
  product,
  lead = false,
}: {
  product: Pick<Product, "name" | "image" | "demoPhoto">;
  lead?: boolean;
}) {
  const { name, image, demoPhoto } = product;
  const smaller = image?.startsWith("https://images.unsplash.com/")
    ? new URL(image)
    : null;
  smaller?.searchParams.set("w", "480");
  smaller?.searchParams.set("q", "70");
  return (
    <CatalogImage
      src={demoPhoto?.sheet ?? image}
      crop={demoPhoto && { kind: "catalog", index: demoPhoto.index }}
      retrySrc={smaller?.href ?? (demoPhoto ? (image ?? undefined) : undefined)}
      alt={name}
      sizes={
        demoPhoto
          ? "(max-width: 767px) 650px, 1100px"
          : "(max-width: 768px) 50vw, 30vw"
      }
      preload={lead}
      fetchPriority={lead ? "high" : undefined}
      className="object-cover"
    />
  );
}
