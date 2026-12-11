import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { renderWithIntl } from "@/test/intl";
import { Notebook } from "./Notebook";

describe("Notebook", () => {
  it("guarda nota en medias estrellas, reseña y spoiler", async () => {
    const user = userEvent.setup();
    const save = vi.fn().mockResolvedValue("saved");
    renderWithIntl(<Notebook initial={{ rating: null, review: "", spoiler: false }} save={save} />);

    await user.click(screen.getByRole("radio", { name: "4,5 de 5 estrellas" }));
    await user.type(screen.getByLabelText("Mi reseña"), "Me ha removido por dentro.");
    await user.click(screen.getByLabelText("Contiene spoilers"));
    await user.click(screen.getByRole("button", { name: "Guardar en el cuaderno" }));

    expect(save).toHaveBeenCalledWith({ rating: 4.5, review: "Me ha removido por dentro.", spoiler: true });
    expect(await screen.findByRole("button", { name: "Guardado" })).toBeInTheDocument();
  });

  it("parte de lo ya guardado y permite quitar la nota", async () => {
    const user = userEvent.setup();
    const save = vi.fn().mockResolvedValue("saved");
    renderWithIntl(<Notebook initial={{ rating: 3, review: "Bien", spoiler: false }} save={save} />);
    expect(screen.getByLabelText("Mi reseña")).toHaveValue("Bien");

    await user.click(screen.getByRole("button", { name: "Quitar nota" }));
    await user.click(screen.getByRole("button", { name: "Guardar en el cuaderno" }));
    expect(save).toHaveBeenCalledWith({ rating: null, review: "Bien", spoiler: false });
  });

  it("avisa si no se ha podido guardar", async () => {
    renderWithIntl(<Notebook initial={{ rating: 2, review: "", spoiler: false }} save={vi.fn().mockResolvedValue("error")} />);
    await userEvent.click(screen.getByRole("button", { name: "Guardar en el cuaderno" }));
    expect(await screen.findByRole("alert")).toBeInTheDocument();
  });
});
