import { screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { renderWithIntl } from "@/test/intl";
import { BottomNav } from "./BottomNav";

vi.mock("next/navigation", () => ({ usePathname: () => "/feed" }));

describe("BottomNav", () => {
  it("enseña cuántos avisos hay sin leer", () => {
    renderWithIntl(<BottomNav unread={3} />);
    expect(screen.getByRole("link", { name: "Avisos (3 avisos sin leer)" })).toHaveAttribute("href", "/avisos");
  });

  it("sin avisos nuevos no hay insignia", () => {
    renderWithIntl(<BottomNav />);
    expect(screen.getByRole("link", { name: "Avisos" })).toBeInTheDocument();
  });
});
