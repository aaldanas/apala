import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { renderWithIntl } from "@/test/intl";
import { ManualBookForm } from "./ManualBookForm";

describe("ManualBookForm", () => {
  it("rellena el título con lo que buscaste y envía el formulario", async () => {
    const action = vi.fn().mockResolvedValue(null);
    renderWithIntl(<ManualBookForm action={action} initialTitle="Bihotz bi" />);
    expect(screen.getByLabelText("Título")).toHaveValue("Bihotz bi");
    await userEvent.type(screen.getByLabelText("Autor o autora"), "Bernardo Atxaga");
    await userEvent.click(screen.getByRole("button", { name: "Añadir a mi apala" }));
    const form = action.mock.calls[0][1] as FormData;
    expect(form.get("title")).toBe("Bihotz bi");
    expect(form.get("authors")).toBe("Bernardo Atxaga");
  });

  it("señala los campos con errores", async () => {
    renderWithIntl(<ManualBookForm action={vi.fn().mockResolvedValue({ errors: { title: true, pages: true } })} />);
    await userEvent.click(screen.getByRole("button", { name: "Añadir a mi apala" }));
    expect(await screen.findByText("Escribe el título.")).toBeInTheDocument();
    expect(screen.getByLabelText("Título")).toHaveAttribute("aria-invalid", "true");
    expect(screen.getByLabelText("Páginas")).toHaveAttribute("aria-invalid", "true");
  });
});
