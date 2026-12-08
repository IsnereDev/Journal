import { describe, expect, it } from "vitest";
import { IMAGE_MAX_BYTES, validateImage } from "./note-image";

function bytes(...values: number[]): Uint8Array {
  return Uint8Array.from([...values, ...new Array(16).fill(0)]);
}

const WEBP = bytes(0x52, 0x49, 0x46, 0x46, 1, 2, 3, 4, 0x57, 0x45, 0x42, 0x50);
const JPEG = bytes(0xff, 0xd8, 0xff, 0xe0);
const PNG = bytes(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a);

describe("validateImage", () => {
  it.each([
    ["webp", WEBP, "image/webp"],
    ["jpeg", JPEG, "image/jpeg"],
    ["png", PNG, "image/png"],
  ])("recognizes a %s file by its content", (_name, file, contentType) => {
    expect(validateImage(file)).toEqual({ ok: true, value: { contentType } });
  });

  it("rejects a file that is not an image even if it claims to be one", () => {
    const html = new TextEncoder().encode("<html><script>alert(1)</script>");

    expect(validateImage(html)).toEqual({ ok: false, error: "invalid_image" });
  });

  it("rejects an empty file", () => {
    expect(validateImage(new Uint8Array())).toEqual({
      ok: false,
      error: "invalid_image",
    });
  });

  it("rejects an image over the size limit", () => {
    const large = new Uint8Array(IMAGE_MAX_BYTES + 1);
    large.set(JPEG);

    expect(validateImage(large)).toEqual({
      ok: false,
      error: "image_too_large",
    });
  });
});
