import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import type { ImageStore } from "../application/ports";

function isMissing(error: unknown): boolean {
  return error instanceof Error && "code" in error && error.code === "ENOENT";
}

export function createFileImageStore(directory: string): ImageStore {
  const root = path.resolve(directory);

  function filePath(key: string): string {
    const resolved = path.resolve(root, key);
    if (!resolved.startsWith(root + path.sep)) {
      throw new Error("Clave de imagen inválida");
    }
    return resolved;
  }

  return {
    async put(key, bytes) {
      const target = filePath(key);
      await mkdir(path.dirname(target), { recursive: true });
      await writeFile(target, bytes);
    },

    async get(key) {
      try {
        return { bytes: new Uint8Array(await readFile(filePath(key))) };
      } catch (error) {
        if (isMissing(error)) {
          return null;
        }
        throw error;
      }
    },

    async delete(key) {
      await rm(filePath(key), { force: true });
    },
  };
}

export function createUnavailableImageStore(): ImageStore {
  const fail = async (): Promise<never> => {
    throw new Error("Falta configurar el almacenamiento de imágenes");
  };
  return { put: fail, get: fail, delete: fail };
}
