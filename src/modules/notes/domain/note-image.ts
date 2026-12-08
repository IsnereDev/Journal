import { err, ok, type Result } from "@/shared/domain/result";

export const IMAGE_MAX_BYTES = 4 * 1024 * 1024;
export const IMAGES_PER_NOTE = 10;

export type ImageContentType = "image/webp" | "image/jpeg" | "image/png";

export type ImageError = "invalid_image" | "image_too_large";

const SIGNATURES: ReadonlyArray<{
  readonly contentType: ImageContentType;
  readonly matches: (bytes: Uint8Array) => boolean;
}> = [
  {
    contentType: "image/jpeg",
    matches: (bytes) => startsWith(bytes, [0xff, 0xd8, 0xff]),
  },
  {
    contentType: "image/png",
    matches: (bytes) =>
      startsWith(bytes, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
  },
  {
    contentType: "image/webp",
    matches: (bytes) =>
      startsWith(bytes, [0x52, 0x49, 0x46, 0x46]) &&
      startsWith(bytes.subarray(8), [0x57, 0x45, 0x42, 0x50]),
  },
];

function startsWith(bytes: Uint8Array, prefix: readonly number[]): boolean {
  return (
    bytes.length >= prefix.length &&
    prefix.every((value, index) => bytes[index] === value)
  );
}

export function validateImage(
  bytes: Uint8Array,
): Result<{ contentType: ImageContentType }, ImageError> {
  if (bytes.length > IMAGE_MAX_BYTES) {
    return err("image_too_large");
  }
  const match = SIGNATURES.find((signature) => signature.matches(bytes));
  return match ? ok({ contentType: match.contentType }) : err("invalid_image");
}
