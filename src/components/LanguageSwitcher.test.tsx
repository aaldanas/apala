import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { renderWithIntl } from "@/test/intl";
import { LanguageSwitcher } from "./LanguageSwitcher";

vi.mock("@/i18n/actions", () => ({ setLocale: vi.fn() }));

describe("LanguageSwitcher", () => {
  it("marca el idioma actual", () => {
    renderWithIntl(<LanguageSwitcher onChange={() => {}} />, "eu");
    expect(screen.getByRole("button", { name: "Euskara" })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("button", { name: "Castellano" })).toHaveAttribute("aria-pressed", "false");
  });

  it("cambia de idioma al pulsar", async () => {
    const onChange = vi.fn();
    renderWithIntl(<LanguageSwitcher onChange={onChange} />);
    await userEvent.click(screen.getByRole("button", { name: "Euskara" }));
    expect(onChange).toHaveBeenCalledWith("eu");
  });
});
