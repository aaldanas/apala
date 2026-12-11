import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { renderWithIntl } from "@/test/intl";
import { InviteCard } from "./InviteCard";

describe("InviteCard", () => {
  it("crea el enlace y lo copia", async () => {
    const user = userEvent.setup();
    const url = "https://apala.app/invitacion/0b7e4c1a-1f2d-4c3b-9a8e-123456789abc";
    renderWithIntl(<InviteCard createInvite={vi.fn().mockResolvedValue({ url })} />);

    await user.click(screen.getByRole("button", { name: "Invitar a un amigo" }));
    expect(await screen.findByText(url)).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Copiar enlace" }));
    expect(await navigator.clipboard.readText()).toBe(url);
    expect(screen.getByRole("button", { name: "Enlace copiado" })).toBeInTheDocument();
  });

  it("avisa si no se ha podido crear", async () => {
    renderWithIntl(<InviteCard createInvite={vi.fn().mockResolvedValue({ error: true })} />);
    await userEvent.click(screen.getByRole("button", { name: "Invitar a un amigo" }));
    expect(await screen.findByRole("alert")).toBeInTheDocument();
  });
});
