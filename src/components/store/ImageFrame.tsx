import type { ReactNode } from "react";
import styles from "./CatalogImage.module.css";

export type ImageState = "loading" | "loaded" | "error";

export function ImageFrame({
  state,
  children,
}: {
  state: ImageState;
  children?: ReactNode;
}) {
  return (
    <span className={styles.frame} data-image-state={state}>
      <span className={styles.tile} aria-hidden="true">
        F
      </span>
      {state === "error" ? (
        <span role="img" aria-label="Image unavailable" className="sr-only" />
      ) : (
        <span className={styles.photo}>{children}</span>
      )}
    </span>
  );
}
