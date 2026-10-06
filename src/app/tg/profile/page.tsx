import { ProfileScreen } from "@/components/screens/profile-screen";

export default function MiniProfile() {
  return <ProfileScreen base="/tg" aboutHref="/tg/about" contactHref="/tg/about#contact" />;
}
