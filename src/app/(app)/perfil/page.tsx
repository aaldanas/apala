import { getTranslations } from "next-intl/server";
import { createInvite, getActiveInvite, revokeInvite, signOut } from "@/app/actions/auth";
import { setShowWantInFeed } from "@/app/actions/social";
import { InviteCard } from "@/components/InviteCard";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import { Toggle } from "@/components/Toggle";
import { getViewer } from "@/lib/auth/viewer";

export default async function ProfilePage() {
  const viewer = await getViewer();
  if (viewer.state !== "member") return null;
  const t = await getTranslations();
  const invite = await getActiveInvite(viewer.userId);

  return (
    <main className="flex flex-1 flex-col gap-5 px-5 pt-5 pb-6">
      <span className="font-display text-xl font-medium italic text-wood-light">apala</span>
      <div className="flex items-center gap-4">
        <div aria-hidden="true" className="flex h-16 w-16 items-center justify-center rounded-full bg-wood-light font-display text-2xl font-semibold text-paper-light">
          {viewer.displayName.slice(0, 1).toUpperCase()}
        </div>
        <h1 className="font-display text-2xl font-semibold">{viewer.displayName}</h1>
      </div>
      <InviteCard initial={invite} createInvite={createInvite} revokeInvite={revokeInvite} />
      <section className="flex flex-col gap-3.5">
        <h2 className="text-xs font-semibold uppercase tracking-[.08em] text-wood">{t("Profile.settings")}</h2>
        <div className="flex items-center justify-between gap-3">
          <span className="text-[14.5px]">{t("Profile.language")}</span>
          <LanguageSwitcher />
        </div>
        <Toggle label={t("Profile.showWant")} initial={viewer.showWantInFeed} onChange={setShowWantInFeed} />
      </section>
      <form action={signOut}>
        <button type="submit" className="min-h-11 text-sm font-medium text-brick">
          {t("Auth.logout")}
        </button>
      </form>
    </main>
  );
}
