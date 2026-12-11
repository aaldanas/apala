import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { Toggle } from "./Toggle";

describe("Toggle", () => {
  it("cambia y guarda el ajuste", async () => {
    const onChange = vi.fn().mockResolvedValue(true);
    render(<Toggle label="Mostrar «Quiero leer» en el feed" initial={false} onChange={onChange} />);
    const toggle = screen.getByRole("switch", { name: "Mostrar «Quiero leer» en el feed" });
    await userEvent.click(toggle);
    expect(onChange).toHaveBeenCalledWith(true);
    expect(toggle).toHaveAttribute("aria-checked", "true");
  });

  it("si no se guarda, vuelve a como estaba", async () => {
    render(<Toggle label="X" initial onChange={vi.fn().mockResolvedValue(false)} />);
    await userEvent.click(screen.getByRole("switch"));
    expect(await screen.findByRole("switch")).toHaveAttribute("aria-checked", "true");
  });
});
