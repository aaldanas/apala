import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { renderWithIntl } from "@/test/intl";
import { RedeemForm } from "./RedeemForm";

describe("RedeemForm", () => {
  it("envía el nombre elegido", async () => {
    const redeem = vi.fn().mockResolvedValue(null);
    renderWithIntl(<RedeemForm redeem={redeem} />);
    await userEvent.type(screen.getByLabelText("¿Cómo te llamas?"), "Jon");
    await userEvent.click(screen.getByRole("button", { name: "Entrar en Apala" }));

    const formData = redeem.mock.calls[0][1] as FormData;
    expect(formData.get("name")).toBe("Jon");
  });

  it("explica que la invitación no vale", async () => {
    renderWithIntl(<RedeemForm redeem={vi.fn().mockResolvedValue({ error: "redeem" })} />);
    await userEvent.type(screen.getByLabelText("¿Cómo te llamas?"), "Jon");
    await userEvent.click(screen.getByRole("button", { name: "Entrar en Apala" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("no es válida");
  });
});
