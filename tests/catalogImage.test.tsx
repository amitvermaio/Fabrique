import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { ImageFrame } from "@/components/store/ImageFrame";
import { CatalogImage } from "@/components/store/CatalogImage";

describe("catalog image states", () => {
  it("renders a decorative monogram during loading", () => {
    const html = renderToStaticMarkup(
      <CatalogImage src="/collections.png" alt="Coastal edit" sizes="50vw" />,
    );
    expect(html).toContain('data-image-state="loading"');
    expect(html).toContain('aria-hidden="true">F</span>');
    expect(html).toContain('alt="Coastal edit"');
    expect(html).not.toContain("Image unavailable");
  });

  it("reveals the photo layer after load without an error label", () => {
    const html = renderToStaticMarkup(
      <ImageFrame state="loaded">
        <span role="img" aria-label="Linen shirt" />
      </ImageFrame>,
    );
    expect(html).toContain('data-image-state="loaded"');
    expect(html).toContain('aria-label="Linen shirt"');
    expect(html).not.toContain("Image unavailable");
  });

  it("replaces failed and missing photos with the same labeled fallback", () => {
    const missing = renderToStaticMarkup(
      <CatalogImage src={null} alt="Linen shirt" sizes="50vw" />,
    );
    const failed = renderToStaticMarkup(
      <ImageFrame state="error">
        <span>Broken photo</span>
      </ImageFrame>,
    );
    expect(missing).toBe(failed);
    expect(failed).toContain('data-image-state="error"');
    expect(failed).toContain('aria-label="Image unavailable"');
    expect(failed).toContain('aria-hidden="true">F</span>');
    expect(failed).not.toContain("Broken photo");
  });
});
