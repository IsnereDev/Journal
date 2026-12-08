"use client";

const MAX_SIDE = 1600;
const QUALITY = 0.82;

export type PreparedImage = {
  readonly blob: Blob;
  readonly width: number;
  readonly height: number;
};

function encode(canvas: HTMLCanvasElement, type: string): Promise<Blob | null> {
  return new Promise((resolve) => canvas.toBlob(resolve, type, QUALITY));
}

export async function prepareImage(file: File): Promise<PreparedImage> {
  const bitmap = await createImageBitmap(file, {
    imageOrientation: "from-image",
  });
  const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
  const width = Math.max(1, Math.round(bitmap.width * scale));
  const height = Math.max(1, Math.round(bitmap.height * scale));

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d");
  if (!context) {
    bitmap.close();
    throw new Error("No se pudo procesar la imagen");
  }
  context.drawImage(bitmap, 0, 0, width, height);
  bitmap.close();

  const webp = await encode(canvas, "image/webp");
  const blob =
    webp?.type === "image/webp" ? webp : await encode(canvas, "image/jpeg");
  if (!blob) {
    throw new Error("No se pudo procesar la imagen");
  }
  return { blob, width, height };
}
