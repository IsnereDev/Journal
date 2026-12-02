import { appIconResponse } from "@/shared/ui/app-icon";

export const size = { width: 64, height: 64 };
export const contentType = "image/png";

export default function Icon() {
  return appIconResponse(size.width, true);
}
