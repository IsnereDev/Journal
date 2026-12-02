import { ImageResponse } from "next/og";

const BRAND = "#2f6f5e";
const PAPER = "#fbfaf7";

export function appIconResponse(size: number, rounded: boolean): ImageResponse {
  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: BRAND,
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
