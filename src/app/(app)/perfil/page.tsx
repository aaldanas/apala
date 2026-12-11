import { getTranslations } from "next-intl/server";
import { createInvite, getActiveInvite, revokeInvite, signOut } from "@/app/actions/auth";
import { InviteCard } from "@/components/InviteCard";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import { getViewer } from "@/lib/auth/viewer";

export default async function ProfilePage() {
  const viewer = await getViewer();
  if (viewer.state !== "member") return null;
  const t = await getTranslations();
  const invite = await getActiveInvite(viewer.userId);

  return (
    <main className="flex flex-1 flex-col gap-5 px-5 pt-5 pb-6">
      <div className="flex items-center justify-between">
        <span className="font-display text-xl font-medium italic text-wood-light">apala</span>
        <LanguageSwitcher />
      </div>
      <div className="flex items-center gap-4">
        <div aria-hidden="true" className="flex h-16 w-16 items-center justify-center rounded-full bg-wood-light font-display text-2xl font-semibold text-paper-light">
          {viewer.displayName.slice(0, 1).toUpperCase()}
        </div>
        <h1 className="font-display text-2xl font-semibold">{viewer.displayName}</h1>
      </div>
      <InviteCard initial={invite} createInvite={createInvite} revokeInvite={revokeInvite} />
      <form action={signOut}>
        <button type="submit" className="min-h-11 text-sm font-medium text-brick">
          {t("Auth.logout")}
        </button>
      </form>
    </main>
  );
}
