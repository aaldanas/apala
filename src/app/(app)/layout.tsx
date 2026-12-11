import { redirect } from "next/navigation";
import { BottomNav } from "@/components/BottomNav";
import { getViewer } from "@/lib/auth/viewer";
import { countUnread } from "@/lib/social/notifications";
import { createClient } from "@/lib/supabase/server";

/** Zona de miembros: exige perfil y añade la barra de navegación inferior. */
export default async function AppLayout({ children }: LayoutProps<"/">) {
  const viewer = await getViewer();
  if (viewer.state === "anonymous") redirect("/entrar");
  if (viewer.state === "no-profile") redirect("/bienvenida");
  const unread = await countUnread(await createClient(), viewer.userId);

  return (
    <div className="flex min-h-full flex-1 flex-col">
      <div className="mx-auto flex w-full max-w-md flex-1 flex-col">{children}</div>
      <BottomNav unread={unread} />
    </div>
  );
}
