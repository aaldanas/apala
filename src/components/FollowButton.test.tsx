import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { renderWithIntl } from "@/test/intl";
import { FollowButton } from "./FollowButton";

describe("FollowButton", () => {
  it("sigue al instante, sin solicitud", async () => {
    const follow = vi.fn().mockResolvedValue(true);
    renderWithIntl(<FollowButton personId="p1" name="Ane" initial={false} follow={follow} />);
    await userEvent.click(screen.getByRole("button", { name: "Seguir a Ane" }));
    expect(follow).toHaveBeenCalledWith("p1", true);
    expect(await screen.findByRole("button", { name: "Dejar de seguir a Ane" })).toHaveTextContent("Siguiendo");
  });

  it("si falla, vuelve a como estaba", async () => {
    renderWithIntl(<FollowButton personId="p1" name="Ane" initial follow={vi.fn().mockResolvedValue(false)} />);
    await userEvent.click(screen.getByRole("button", { name: "Dejar de seguir a Ane" }));
    expect(await screen.findByRole("button", { name: "Dejar de seguir a Ane" })).toBeInTheDocument();
  });
});
