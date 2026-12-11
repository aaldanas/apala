import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { renderWithIntl } from "@/test/intl";
import { PhotoPicker } from "./PhotoPicker";

const file = new File(["foto"], "yo.jpg", { type: "image/jpeg" });

function setup(initial: string | null, saved: string | null = "/foto/ane?v=2") {
  const setPhoto = vi.fn().mockResolvedValue(saved);
  const removePhoto = vi.fn().mockResolvedValue(true);
  const resize = vi.fn().mockResolvedValue("data:image/jpeg;base64,AAAA");
  const view = renderWithIntl(<PhotoPicker name="Ane" initial={initial} setPhoto={setPhoto} removePhoto={removePhoto} resize={resize} />);
  return { ...view, setPhoto, removePhoto, resize, user: userEvent.setup() };
}

describe("PhotoPicker", () => {
  it("sin foto enseña la inicial y deja añadir una", async () => {
    const { container, user, setPhoto, resize } = setup(null);
    expect(container.querySelector("img")).toBeNull();
    await user.upload(screen.getByLabelText("Añadir foto"), file);
    await waitFor(() => expect(setPhoto).toHaveBeenCalledWith("data:image/jpeg;base64,AAAA"));
    expect(resize).toHaveBeenCalledWith(file);
    expect(container.querySelector("img")).toHaveAttribute("src", "/foto/ane?v=2");
    expect(screen.getByLabelText("Cambiar foto")).toBeInTheDocument();
  });

  it("si no se puede guardar, lo dice", async () => {
    const { user } = setup(null, null);
    await user.upload(screen.getByLabelText("Añadir foto"), file);
    expect(await screen.findByText(/No se ha podido guardar la foto/)).toBeInTheDocument();
  });

  it("se puede quitar la foto", async () => {
    const { container, user, removePhoto } = setup("/foto/ane?v=1");
    await user.click(screen.getByRole("button", { name: "Quitar foto" }));
    expect(removePhoto).toHaveBeenCalled();
    await waitFor(() => expect(container.querySelector("img")).toBeNull());
  });
});
