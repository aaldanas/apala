import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { renderWithIntl } from "@/test/intl";
import { ReadingProgress } from "./ReadingProgress";

describe("ReadingProgress", () => {
  it("enseña el porcentaje en el arco y lo actualiza al guardar la página", async () => {
    const save = vi.fn().mockResolvedValue("saved");
    const user = userEvent.setup();
    renderWithIntl(<ReadingProgress initialPage={103} totalPages={412} save={save} />);
    expect(screen.getByRole("img", { name: "Llevas el 25 % leído" })).toBeInTheDocument();
    expect(screen.getByText("Página 103 de 412")).toBeInTheDocument();

    const input = screen.getByLabelText("¿Por qué página vas?");
    await user.clear(input);
    await user.type(input, "206");
    await user.click(screen.getByRole("button", { name: "Guardar" }));
    expect(save).toHaveBeenCalledWith(206, null);
    expect(await screen.findByRole("img", { name: "Llevas el 50 % leído" })).toBeInTheDocument();
    expect(screen.getByText("Página 206 de 412")).toBeInTheDocument();
    expect(screen.getByText("Guardado")).toBeInTheDocument();
  });

  it("no deja pasar del número de páginas del libro", async () => {
    const save = vi.fn();
    const user = userEvent.setup();
    renderWithIntl(<ReadingProgress initialPage={null} totalPages={412} save={save} />);
    expect(screen.getByText("Todavía no has apuntado por qué página vas.")).toBeInTheDocument();
    expect(screen.queryByTestId("progress-arc")).not.toBeInTheDocument();

    await user.type(screen.getByLabelText("¿Por qué página vas?"), "500");
    await user.click(screen.getByRole("button", { name: "Guardar" }));
    expect(save).not.toHaveBeenCalled();
    expect(screen.getByText("El libro tiene 412 páginas.")).toBeInTheDocument();
  });

  it("pide el total de páginas si el libro no lo tiene", async () => {
    const save = vi.fn().mockResolvedValue("saved");
    const user = userEvent.setup();
    renderWithIntl(<ReadingProgress initialPage={null} totalPages={null} save={save} />);
    expect(screen.getByRole("img", { name: "Sin porcentaje todavía" })).toBeInTheDocument();

    await user.type(screen.getByLabelText("¿Por qué página vas?"), "30");
    await user.type(screen.getByLabelText("Páginas del libro"), "120");
    await user.click(screen.getByRole("button", { name: "Guardar" }));
    expect(save).toHaveBeenCalledWith(30, 120);
    expect(await screen.findByRole("img", { name: "Llevas el 25 % leído" })).toBeInTheDocument();
    expect(screen.queryByLabelText("Páginas del libro")).not.toBeInTheDocument();
  });

  it("avisa si no se ha podido guardar", async () => {
    const save = vi.fn().mockResolvedValue("error");
    const user = userEvent.setup();
    renderWithIntl(<ReadingProgress initialPage={10} totalPages={100} save={save} />);
    const input = screen.getByLabelText("¿Por qué página vas?");
    await user.clear(input);
    await user.type(input, "20");
    await user.click(screen.getByRole("button", { name: "Guardar" }));
    expect(await screen.findByText(/No se ha podido guardar/)).toBeInTheDocument();
    expect(screen.getByRole("img", { name: "Llevas el 10 % leído" })).toBeInTheDocument();
  });

  it("funciona en euskera", () => {
    renderWithIntl(<ReadingProgress initialPage={50} totalPages={200} save={vi.fn()} />, "eu");
    expect(screen.getByText("%25")).toBeInTheDocument();
  });
});
