import { ImageResponse } from "next/og";

export const alt = "Outdoor Haus. Thoughtfully designed outdoor rooms in Dubai.";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          background: "#6F7B63",
          color: "#EFE7DB",
          padding: "72px",
        }}
      >
        <div
          style={{
            display: "flex",
            fontSize: 28,
            letterSpacing: "0.22em",
            textTransform: "uppercase",
          }}
        >
          Outdoor Haus
        </div>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ display: "flex", fontSize: 68, lineHeight: 1.05, maxWidth: 920 }}>
            Thoughtfully Designed. Beautifully Built.
          </div>
          <div style={{ display: "flex", marginTop: 28, fontSize: 28 }}>
            Pergolas, outdoor kitchens, and gardens in Dubai
          </div>
        </div>
      </div>
    ),
    { ...size },
  );
}
