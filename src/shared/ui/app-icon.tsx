import { ImageResponse } from "next/og";

const BRAND_GRADIENT = "linear-gradient(140deg, #fbbf77, #f97362)";
const PAPER = "#ffffff";

export function appIconResponse(size: number, rounded: boolean): ImageResponse {
  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        backgroundImage: BRAND_GRADIENT,
        color: PAPER,
        fontSize: size * 0.62,
        fontWeight: 700,
        borderRadius: rounded ? size * 0.22 : 0,
      }}
    >
      J
    </div>,
    { width: size, height: size },
  );
}
