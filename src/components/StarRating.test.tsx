import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { renderWithIntl } from "@/test/intl";
import { StarRating } from "./StarRating";

describe("StarRating", () => {
  it("ofrece las 10 notas posibles, de 0,5 a 5", () => {
    renderWithIntl(<StarRating value={null} onChange={() => {}} />);
    expect(screen.getAllByRole("radio")).toHaveLength(10);
    expect(screen.getByRole("radio", { name: "0,5 de 5 estrellas" })).toBeInTheDocument();
    expect(screen.getByRole("radio", { name: "5 de 5 estrellas" })).toBeInTheDocument();
  });

  it("marca la nota actual y avisa al elegir media estrella", async () => {
    const onChange = vi.fn();
    renderWithIntl(<StarRating value={4.5} onChange={onChange} />);
    expect(screen.getByRole("radio", { name: "4,5 de 5 estrellas" })).toHaveAttribute("aria-checked", "true");

    await userEvent.click(screen.getByRole("radio", { name: "3,5 de 5 estrellas" }));
    expect(onChange).toHaveBeenCalledWith(3.5);
  });

  it("se lee en euskera", () => {
    renderWithIntl(<StarRating value={null} onChange={() => {}} />, "eu");
    expect(screen.getByRole("radiogroup", { name: "Balorazioa" })).toBeInTheDocument();
  });
});
