import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { renderWithIntl } from "@/test/intl";
import { BioForm } from "./BioForm";

describe("BioForm", () => {
  it("guarda la descripción y cuenta los caracteres", async () => {
    const setBio = vi.fn().mockResolvedValue(true);
    const user = userEvent.setup();
    renderWithIntl(<BioForm initial={null} setBio={setBio} />);
    const save = screen.getByRole("button", { name: "Guardar" });
    expect(save).toBeDisabled();

    await user.type(screen.getByLabelText("Sobre ti"), "Novela negra");
    expect(screen.getByText("12/160")).toBeInTheDocument();
    await user.click(save);
    expect(setBio).toHaveBeenCalledWith("Novela negra");
    expect(await screen.findByText("Guardado")).toBeInTheDocument();
  });

  it("avisa si no se ha podido guardar", async () => {
    const setBio = vi.fn().mockResolvedValue(false);
    const user = userEvent.setup();
    renderWithIntl(<BioForm initial="Poesía" setBio={setBio} />);
    await user.type(screen.getByLabelText("Sobre ti"), " vasca");
    await user.click(screen.getByRole("button", { name: "Guardar" }));
    expect(await screen.findByText(/No se ha podido guardar/)).toBeInTheDocument();
  });
});
