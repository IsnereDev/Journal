import { appIconResponse } from "@/shared/ui/app-icon";

export const size = { width: 96, height: 96 };
export const contentType = "image/png";

export default function Icon() {
  return appIconResponse(size.width, true);
}
