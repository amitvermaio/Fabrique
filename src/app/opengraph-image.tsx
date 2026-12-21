import { ImageResponse } from "next/og";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
export const alt = "Fabrique · The Coastal Edit";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export default async function Image() {
  const photo = await readFile(join(process.cwd(), "public", "coast.png"));
  return new ImageResponse(
    <div
      style={{
        display: "flex",
        width: "100%",
        height: "100%",
        backgroundColor: "#171e25",
        color: "#fcfbf8",
      }}
    >
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          padding: "60px",
          width: 600,
        }}
      >
        <div style={{ fontSize: 108, letterSpacing: -6 }}>Fabrique</div>
        <div style={{ marginTop: 24, fontSize: 23, letterSpacing: 7 }}>
          THE COASTAL EDIT
        </div>
      </div>
      {/* eslint-disable-next-line @next/next/no-img-element -- Next ImageResponse renders embedded image bytes. */}
      <img
        width={600}
        height={630}
        style={{ objectFit: "cover" }}
        alt=""
        src={"data:image/png;base64," + photo.toString("base64")}
      />
    </div>,
    size,
  );
}
