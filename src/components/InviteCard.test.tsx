import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { renderWithIntl } from "@/test/intl";
import { InviteCard } from "./InviteCard";

const invite = {
  code: "0b7e4c1a-1f2d-4c3b-9a8e-123456789abc",
  url: "https://apala.app/invitacion/0b7e4c1a-1f2d-4c3b-9a8e-123456789abc",
  uses: 0,
  expiresAt: "2027-01-10T12:00:00Z",
};

describe("InviteCard", () => {
  it("crea el enlace de grupo y lo copia", async () => {
    const user = userEvent.setup();
    renderWithIntl(
      <InviteCard initial={null} createInvite={vi.fn().mockResolvedValue({ invite })} revokeInvite={vi.fn()} />,
    );
    await user.click(screen.getByRole("button", { name: "Crear enlace de invitación" }));
    expect(await screen.findByText(invite.url)).toBeInTheDocument();
    expect(screen.getByText(/Nadie lo ha usado todavía/)).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Copiar enlace" }));
    expect(await navigator.clipboard.readText()).toBe(invite.url);
  });

  it("muestra el enlace vigente con cuántos lo han usado", () => {
    renderWithIntl(<InviteCard initial={{ ...invite, uses: 3 }} createInvite={vi.fn()} revokeInvite={vi.fn()} />);
    expect(screen.getByText(/Lo han usado 3 personas/)).toBeInTheDocument();
  });

  it("se puede anular y crear otro", async () => {
    const revoke = vi.fn().mockResolvedValue(true);
    renderWithIntl(<InviteCard initial={invite} createInvite={vi.fn()} revokeInvite={revoke} />);
    await userEvent.click(screen.getByRole("button", { name: "Anular enlace" }));
    expect(revoke).toHaveBeenCalledWith(invite.code);
    expect(await screen.findByRole("button", { name: "Crear enlace de invitación" })).toBeInTheDocument();
  });

  it("avisa si no se ha podido crear", async () => {
    renderWithIntl(<InviteCard initial={null} createInvite={vi.fn().mockResolvedValue({ error: true })} revokeInvite={vi.fn()} />);
    await userEvent.click(screen.getByRole("button", { name: "Crear enlace de invitación" }));
    expect(await screen.findByRole("alert")).toBeInTheDocument();
  });
});
