import { ImageResponse } from "next/og";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const alt = "Lumi's Spark: fashion, kitchen and household";

export default function Image() {
  return new ImageResponse(
    <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", background: "#fbf7ef", color: "#23211f" }}>
      <div style={{ fontSize: 110 }}>Lumi&apos;s Spark</div>
      <div style={{ width: 220, height: 6, background: "#b8913a", margin: "24px 0" }} />
      <div style={{ fontSize: 40 }}>Fashion · Kitchen · Household</div>
    </div>, size);
}
