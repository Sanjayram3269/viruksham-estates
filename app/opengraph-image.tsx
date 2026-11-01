import { ImageResponse } from "next/og";
export const alt = "Viruksham Estates — Your Trust, Our Commitment";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export default function Image() {
  return new ImageResponse(
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        width: "100%",
        height: "100%",
        padding: "80px",
        background: "#182320",
        color: "#f8f5ee",
        border: "20px solid #8e7153",
      }}
    >
      <div style={{ fontSize: 26, letterSpacing: 6 }}>VIRUKSHAM ESTATES</div>
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          fontSize: 88,
          lineHeight: 1.05,
          fontFamily: "serif",
        }}
      >
        <span>A place to belong.</span>
        <span>A future to build.</span>
      </div>
      <div style={{ fontSize: 24, color: "#e6d4af" }}>
        Your Trust, Our Commitment
      </div>
    </div>,
    size,
  );
}
