import profile from "@/data/profile.json";
import { ChatPortfolio } from "@/components/ChatPortfolio";
import type { Profile } from "@/lib/types";

export default function Home() {
  return <ChatPortfolio profile={profile as Profile} />;
}
