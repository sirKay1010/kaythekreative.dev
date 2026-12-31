import Landing from "@/components/landing/Landing";
import { metaFor } from "@/lib/meta";

export const metadata = metaFor.home;

export default function Home() {
  return <Landing />;
}
