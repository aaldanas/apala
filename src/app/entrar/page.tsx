import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { LoginForm } from "@/components/LoginForm";
import { Screen } from "@/components/Screen";
import { getViewer } from "@/lib/auth/viewer";

export default async function LoginPage() {
  const viewer = await getViewer();
  if (viewer.state !== "anonymous") redirect("/");
  const t = await getTranslations("Auth");

  return (
    <Screen>
      <h1 className="font-display text-3xl font-semibold">{t("title")}</h1>
      <LoginForm />
      <p className="text-sm leading-relaxed text-ink-soft">{t("inviteOnly")}</p>
    </Screen>
  );
}
