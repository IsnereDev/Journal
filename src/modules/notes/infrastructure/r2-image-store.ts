import { AwsClient } from "aws4fetch";
import type { ImageStore } from "../application/ports";

export type R2Settings = {
  readonly endpoint: string;
  readonly bucket: string;
  readonly accessKeyId: string;
  readonly secretAccessKey: string;
};

export function createR2ImageStore(settings: R2Settings): ImageStore {
  const client = new AwsClient({
    accessKeyId: settings.accessKeyId,
    secretAccessKey: settings.secretAccessKey,
    service: "s3",
    region: "auto",
  });
  const base = `${settings.endpoint.replace(/\/+$/, "")}/${settings.bucket}`;

  function objectUrl(key: string): string {
    return `${base}/${key.split("/").map(encodeURIComponent).join("/")}`;
  }

  async function send(
    key: string,
    init: RequestInit,
    allowed: readonly number[] = [],
  ): Promise<Response> {
    const response = await client.fetch(objectUrl(key), init);
    if (!response.ok && !allowed.includes(response.status)) {
      throw new Error(
        `El almacenamiento de imágenes respondió ${response.status}`,
      );
    }
    return response;
  }

  return {
    async put(key, bytes, contentType) {
      await send(key, {
        method: "PUT",
        body: new Uint8Array(bytes),
        headers: { "Content-Type": contentType },
      });
    },

    async get(key) {
      const response = await send(key, { method: "GET" }, [404]);
      if (response.status === 404) {
        return null;
      }
      return { bytes: new Uint8Array(await response.arrayBuffer()) };
    },

    async delete(key) {
      await send(key, { method: "DELETE" }, [404]);
    },
  };
}
