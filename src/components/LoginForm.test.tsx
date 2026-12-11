import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { renderWithIntl } from "@/test/intl";
import { LoginForm } from "./LoginForm";

const auth = {
  signInWithOtp: vi.fn(),
  signInWithOAuth: vi.fn(),
};
vi.mock("@/lib/supabase/client", () => ({ createClient: () => ({ auth }) }));

beforeEach(() => {
  auth.signInWithOtp.mockReset().mockResolvedValue({ error: null });
  auth.signInWithOAuth.mockReset().mockResolvedValue({ error: null });
});

describe("LoginForm", () => {
  it("envía el enlace mágico y lo confirma", async () => {
    renderWithIntl(<LoginForm />);
    await userEvent.type(screen.getByLabelText("Tu email"), "ane@correo.com");
    await userEvent.click(screen.getByRole("button", { name: "Enviarme el enlace" }));

    expect(auth.signInWithOtp).toHaveBeenCalledWith({
      email: "ane@correo.com",
      options: { emailRedirectTo: `${window.location.origin}/auth/callback` },
    });
    expect(await screen.findByRole("status")).toHaveTextContent("ane@correo.com");
  });

  it("avisa si no se ha podido enviar", async () => {
    auth.signInWithOtp.mockResolvedValue({ error: new Error("rate limit") });
    renderWithIntl(<LoginForm />);
    await userEvent.type(screen.getByLabelText("Tu email"), "ane@correo.com");
    await userEvent.click(screen.getByRole("button", { name: "Enviarme el enlace" }));
    expect(await screen.findByRole("alert")).toBeInTheDocument();
  });

  it("si se ha alcanzado el límite de correos, pide esperar o entrar con Google", async () => {
    auth.signInWithOtp.mockResolvedValue({ error: { status: 429, code: "over_email_send_rate_limit" } });
    renderWithIntl(<LoginForm />);
    await userEvent.type(screen.getByLabelText("Tu email"), "ane@correo.com");
    await userEvent.click(screen.getByRole("button", { name: "Enviarme el enlace" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("entra con Google");
  });

  it("entra con Google", async () => {
    renderWithIntl(<LoginForm />, "eu");
    await userEvent.click(screen.getByRole("button", { name: "Jarraitu Googlerekin" }));
    expect(auth.signInWithOAuth).toHaveBeenCalledWith({
      provider: "google",
      options: { redirectTo: `${window.location.origin}/auth/callback` },
    });
  });
});
