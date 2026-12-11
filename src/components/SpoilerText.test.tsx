import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { SpoilerText } from "./SpoilerText";

describe("SpoilerText", () => {
  it("oculta la reseña hasta que se toca", async () => {
    render(<SpoilerText text="Al final muere el perro." hiddenLabel="Contiene spoilers. Toca para leer." />);
    expect(screen.queryByText("Al final muere el perro.")).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Contiene spoilers. Toca para leer." }));
    expect(screen.getByText("Al final muere el perro.")).toBeInTheDocument();
  });
});
