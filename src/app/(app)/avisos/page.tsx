import { getTranslations } from "next-intl/server";
import { markNotificationsRead } from "@/app/actions/notifications";
import { NotificationList } from "@/components/NotificationList";
import { getViewer } from "@/lib/auth/viewer";
import { getNotifications } from "@/lib/social/notifications";
import { createClient } from "@/lib/supabase/server";

export default async function NotificationsPage() {
  const viewer = await getViewer();
  if (viewer.state !== "member") return null;
  const t = await getTranslations("Notifications");
  const items = await getNotifications(await createClient(), viewer.userId);

  return (
    <main className="flex flex-1 flex-col gap-3 px-3.5 pt-5 pb-6">
      <header className="flex flex-col gap-1.5 px-1.5">
        <span className="font-display text-xl font-medium italic text-wood-light">apala</span>
        <h1 className="font-display text-3xl font-semibold">{t("title")}</h1>
      </header>
      <NotificationList initial={items} markRead={markNotificationsRead} />
    </main>
  );
}
