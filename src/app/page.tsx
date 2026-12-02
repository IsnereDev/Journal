import { redirect } from "next/navigation";
import { HOME_PATH } from "@/modules/identity";

export default function RootPage() {
  redirect(HOME_PATH);
}
