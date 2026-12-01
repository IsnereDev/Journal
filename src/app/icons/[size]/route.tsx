import { appIconResponse } from "@/shared/ui/app-icon";

const ALLOWED_SIZES = new Set([192, 512]);

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ size: string }> },
): Promise<Response> {
  const size = Number((await params).size);
  if (!ALLOWED_SIZES.has(size)) {
    return new Response("No encontrado", { status: 404 });
  }
  return appIconResponse(size, false);
}
