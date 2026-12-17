import { redirect } from "next/navigation";
import Door from "@/components/studio/Door";
import { hasPassword } from "@/lib/studio/auth";
import { isKay } from "@/lib/studio/session";

export default async function SignIn() {
  if (await isKay()) redirect("/studio");
  return <Door ready={hasPassword()} />;
}
