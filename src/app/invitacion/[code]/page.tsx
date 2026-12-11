import { getTranslations } from "next-intl/server";
import { acceptInvite } from "@/app/actions/auth";
import { Screen } from "@/components/Screen";
import { ShelfIllustration } from "@/components/Shelf";
import { isInviteCode } from "@/lib/auth/invite";
import { supabaseEnv } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";

async function inviterName(code: string): Promise<string | null> {
  if (!isInviteCode(code) || !supabaseEnv()) return null;
  const supabase = await createClient();
  const { data } = await supabase.rpc("invite_info", { invite_code: code });
  const row = Array.isArray(data) ? data[0] : null;
  return row?.inviter_name ?? null;
}

export default async function InvitePage(props: PageProps<"/invitacion/[code]">) {
  const { code } = await props.params;
  const t = await getTranslations();
  const name = await inviterName(code);

  if (!name) {
    return (
      <Screen>
        <p className="font-serif text-lg leading-relaxed">{t("Invite.invalid")}</p>
      </Screen>
    );
  }

  return (
    <Screen>
      <ShelfIllustration />
      <div className="flex flex-col items-center gap-4 text-center">
        <h1 className="font-display text-6xl font-medium italic">{t("App.name")}</h1>
        <p className="font-serif text-lg leading-relaxed">{t("App.tagline")}</p>
        <p className="rounded-full border border-sand bg-paper-light px-4 py-2 text-sm font-medium">
          {t("Invite.invitedBy", { name })}
        </p>
      </div>
      <form action={acceptInvite.bind(null, code)}>
        <button type="submit" className="min-h-13 w-full rounded-xl bg-wood text-[15px] font-semibold text-paper-light">
          {t("Invite.accept")}
        </button>
      </form>
    </Screen>
  );
}
