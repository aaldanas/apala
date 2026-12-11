import Link from "next/link";
import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { LoginForm } from "@/components/LoginForm";
import { Screen } from "@/components/Screen";
import { getViewer } from "@/lib/auth/viewer";

export default async function LoginPage(props: PageProps<"/entrar">) {
  const { error } = await props.searchParams;
  const viewer = await getViewer();
  if (viewer.state !== "anonymous") redirect("/");
  const t = await getTranslations("Auth");

  return (
    <Screen>
      <h1 className="font-display text-3xl font-semibold">{t("title")}</h1>
      {error && (
        <p role="alert" className="rounded-xl bg-paper-light p-4 text-sm leading-relaxed text-brick">
          {t("linkError")}
        </p>
      )}
      <LoginForm />
      <p className="text-sm leading-relaxed text-ink-soft">{t("inviteOnly")}</p>
      <Link href="/privacidad" className="text-sm font-medium text-wood underline">
        {t("privacy")}
      </Link>
    </Screen>
  );
}
