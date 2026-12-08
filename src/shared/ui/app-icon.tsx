import { ImageResponse } from "next/og";
import { APP_ICON_DATA_URI } from "./app-icon-art";

export function appIconResponse(size: number, rounded: boolean): ImageResponse {
  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        overflow: "hidden",
        borderRadius: rounded ? size * 0.225 : 0,
      }}
    >
      {/* biome-ignore lint/performance/noImgElement: ImageResponse only renders plain img elements */}
      <img src={APP_ICON_DATA_URI} width={size} height={size} alt="" />
    </div>,
    { width: size, height: size },
  );
}
