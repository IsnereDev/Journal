import { z } from "zod";

const r2Keys = [
  "R2_ENDPOINT",
  "R2_NOTES_BUCKET",
  "R2_ACCESS_KEY_ID",
  "R2_SECRET_ACCESS_KEY",
] as const;

const schema = z
  .object({
    DATABASE_URL: z.url(),
    AUTH_SECRET: z.string().min(32),
    APP_URL: z.url(),
    SETUP_CODE: z.string().min(16).optional(),
    NODE_ENV: z
      .enum(["development", "test", "production"])
      .default("development"),
    R2_ENDPOINT: z.url().optional(),
    R2_NOTES_BUCKET: z.string().min(3).optional(),
    R2_ACCESS_KEY_ID: z.string().min(16).optional(),
    R2_SECRET_ACCESS_KEY: z.string().min(16).optional(),
  })
  .refine(
    (values) => {
      const present = r2Keys.filter((key) => values[key] !== undefined);
      return present.length === 0 || present.length === r2Keys.length;
    },
    { message: "Configura las cuatro variables de R2 o ninguna", path: ["R2"] },
  )
  .transform(
    ({
      R2_ENDPOINT,
      R2_NOTES_BUCKET,
      R2_ACCESS_KEY_ID,
      R2_SECRET_ACCESS_KEY,
      ...rest
    }) => ({
      ...rest,
      R2_NOTES:
        R2_ENDPOINT &&
        R2_NOTES_BUCKET &&
        R2_ACCESS_KEY_ID &&
        R2_SECRET_ACCESS_KEY
          ? {
              endpoint: R2_ENDPOINT,
              bucket: R2_NOTES_BUCKET,
              accessKeyId: R2_ACCESS_KEY_ID,
              secretAccessKey: R2_SECRET_ACCESS_KEY,
            }
          : null,
    }),
  );

export type Env = z.output<typeof schema>;

export function parseEnv(source: Record<string, string | undefined>): Env {
  const parsed = schema.safeParse(source);
  if (!parsed.success) {
    const missing = parsed.error.issues
      .map((issue) => issue.path.join("."))
      .join(", ");
    throw new Error(`Variables de entorno inválidas o ausentes: ${missing}`);
  }
  return parsed.data;
}

export const env = parseEnv(process.env);
