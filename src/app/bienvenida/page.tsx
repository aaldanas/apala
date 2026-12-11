import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { redeemInvite, signOut } from "@/app/actions/auth";
import { RedeemForm } from "@/components/RedeemForm";
import { Screen } from "@/components/Screen";
import { INVITE_COOKIE, isInviteCode } from "@/lib/auth/invite";
import { getViewer } from "@/lib/auth/viewer";

export default async function WelcomePage() {
  const viewer = await getViewer();
  if (viewer.state === "anonymous") redirect("/entrar");
  if (viewer.state === "member") redirect("/");

  const t = await getTranslations();
  const hasInvite = isInviteCode((await cookies()).get(INVITE_COOKIE)?.value);

  return (
    <Screen>
      <h1 className="font-display text-3xl font-semibold">{t("Invite.welcomeTitle")}</h1>
      {hasInvite ? (
        <RedeemForm redeem={redeemInvite} />
      ) : (
        <p className="font-serif text-lg leading-relaxed">{t("Invite.noInvite")}</p>
      )}
      <form action={signOut}>
        <button type="submit" className="min-h-11 text-sm font-medium text-brick">
          {t("Auth.logout")}
        </button>
      </form>
    </Screen>
  );
}
