import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ProfileDetails } from "@/components/pages/settings/Profile/Profile";
import { toast } from "@/components/ui/toast";
import { updateProfile } from "@/server/auth/auth.controller";
import { expectAccessible } from "../../a11y";

vi.mock("@/server/auth/auth.controller", () => ({ updateProfile: vi.fn() }));
vi.mock("@/hooks/use-browser-time-zone", () => ({ useBrowserTimeZone: () => "Europe/Madrid" }));
const screenWidth = vi.hoisted(() => ({ isMobile: false }));
vi.mock("@/hooks/use-mobile", () => ({ useIsMobile: () => screenWidth.isMobile }));
vi.mock("@/components/ui/toast", () => ({ toast: { add: vi.fn() } }));

const ADA = {
  name: "Ada",
  email: "ada@example.com",
  photoUrl: "https://example.com/ada.png",
  birthDate: new Date("1990-12-05T00:00:00Z"),
  timeZone: "America/Sao_Paulo",
};
const NOBODY = { name: null, email: "ada@example.com", photoUrl: null, birthDate: null, timeZone: null };

const edit = () => userEvent.click(screen.getByRole("button", { name: "Edit profile" }));
const save = () => userEvent.click(screen.getByRole("button", { name: "Save" }));
const field = (name: string) => screen.getByLabelText(name) as HTMLInputElement;
const birthday = () => within(screen.getByRole("group", { name: "Birthday" })).getAllByRole("textbox") as HTMLInputElement[];
const sent = () => Object.fromEntries(vi.mocked(updateProfile).mock.calls[0][1]);

beforeEach(() => {
  vi.clearAllMocks();
  screenWidth.isMobile = false;
  vi.mocked(updateProfile).mockResolvedValue({ saved: true });
});

// Base UI shows a photo once a separate Image has loaded it, which jsdom never does.
class LoadedImage {
  onload?: () => void;
  set src(_url: string) {
    queueMicrotask(() => this.onload?.());
  }
}
const photo = () => screen.queryByRole("img", { name: "Your profile" })?.getAttribute("src");

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("ProfileDetails", () => {
  it("previews a photo as its address is typed, and goes back to the saved one on Cancel", async () => {
    vi.stubGlobal("Image", LoadedImage);
    render(<ProfileDetails {...ADA} />);
    await waitFor(() => expect(photo()).toBe(ADA.photoUrl));
    await edit();
    await userEvent.clear(field("Photo address"));
    // Blank, or not a whole address: the initial instead.
    await waitFor(() => expect(photo()).toBeUndefined());
    expect(screen.getByText("A")).toBeTruthy();
    await userEvent.type(field("Photo address"), "https://example.com/new.png");
    await waitFor(() => expect(photo()).toBe("https://example.com/new.png"));
    await userEvent.click(screen.getByRole("button", { name: "Cancel" }));
    await waitFor(() => expect(photo()).toBe(ADA.photoUrl));
    expect(updateProfile).not.toHaveBeenCalled();
    await edit();
    expect(field("Photo address").value).toBe(ADA.photoUrl);
    expect(photo()).toBe(ADA.photoUrl);
  });

  it("asks for the photo beside the form, or after its buttons on phones, keeping what was typed", async () => {
    const logged = vi.spyOn(console, "error");
    const { rerender } = render(<ProfileDetails {...ADA} />);
    await edit();
    expect(document.activeElement).toBe(field("Name"));
    const comesAfterSave = () =>
      Boolean(
        screen.getByRole("button", { name: "Save" }).compareDocumentPosition(field("Photo address")) &
          Node.DOCUMENT_POSITION_FOLLOWING,
      );
    expect(comesAfterSave()).toBe(false);
    await userEvent.clear(field("Photo address"));
    await userEvent.type(field("Photo address"), "https://example.com/new.png");
    screenWidth.isMobile = true;
    rerender(<ProfileDetails {...ADA} />);
    expect(comesAfterSave()).toBe(true);
    await expectAccessible();
    await save();
    await waitFor(() => expect(updateProfile).toHaveBeenCalled());
    expect(sent().photoUrl).toBe("https://example.com/new.png");
    expect(logged).not.toHaveBeenCalled();
    logged.mockRestore();
  });

  it("shows what's stored, with no fields until it's edited", async () => {
    render(<ProfileDetails {...ADA} />);
    for (const text of ["ada@example.com", "Ada", "December 5, 1990", "America/Sao Paulo"]) expect(screen.getByText(text)).toBeTruthy();
    expect(screen.queryByText("Photo address")).toBeNull();
    expect(screen.queryByRole("textbox")).toBeNull();
    expect(screen.queryByRole("button", { name: "Save" })).toBeNull();
    await expectAccessible();
  });

  it("says what isn't set, and takes the timezone from the browser", async () => {
    render(<ProfileDetails {...NOBODY} />);
    // The name and the birthday.
    expect(screen.getAllByText("Not set")).toHaveLength(2);
    expect(screen.getByText("Europe/Madrid")).toBeTruthy();
    await edit();
    expect(field("Timezone").value).toBe("Europe/Madrid");
  });

  it("opens every field filled in, with the email read-only", async () => {
    render(<ProfileDetails {...ADA} />);
    await edit();
    expect(document.activeElement).toBe(field("Name"));
    expect([field("Name").value, field("Photo address").value, field("Timezone").value]).toEqual([
      "Ada",
      "https://example.com/ada.png",
      "America/Sao Paulo",
    ]);
    expect(birthday().map(({ value }) => value)).toEqual(["05", "12", "1990"]);
    expect(screen.queryByLabelText("Email")).toBeNull();
    expect(screen.getByText("ada@example.com")).toBeTruthy();
    await expectAccessible();
  });

  it("saves the fields, then shows the profile again", async () => {
    render(<ProfileDetails {...ADA} />);
    await edit();
    await userEvent.clear(field("Name"));
    await userEvent.type(field("Name"), "Ada L.");
    await userEvent.clear(field("Timezone"));
    await userEvent.type(field("Timezone"), "lisb");
    await userEvent.click(await screen.findByRole("option", { name: "Europe/Lisbon" }));
    await save();
    await waitFor(() => expect(toast.add).toHaveBeenCalledWith({ description: "Your profile is saved." }));
    expect(sent()).toEqual({
      name: "Ada L.",
      photoUrl: "https://example.com/ada.png",
      birthDay: "05",
      birthMonth: "12",
      birthYear: "1990",
      timeZone: "Europe/Lisbon",
    });
    await waitFor(() => expect(document.activeElement).toBe(screen.getByRole("button", { name: "Edit profile" })));
  });

  it("clears the timezone", async () => {
    render(<ProfileDetails {...ADA} />);
    await edit();
    await userEvent.clear(field("Timezone"));
    await save();
    await waitFor(() => expect(updateProfile).toHaveBeenCalled());
    expect(sent().timeZone).toBe("");
  });

  it("shows each field's error beside it and keeps what was typed", async () => {
    vi.mocked(updateProfile).mockResolvedValue({
      errors: { photoUrl: "Bad address.", birthDate: "Birthday: enter the day, month and year.", timeZone: "Choose one." },
    });
    render(<ProfileDetails {...ADA} />);
    await edit();
    await userEvent.clear(birthday()[0]);
    await userEvent.clear(field("Name"));
    await userEvent.type(field("Name"), "Typed");
    await save();
    expect(await screen.findByText("Bad address.")).toBeTruthy();
    expect(field("Photo address").getAttribute("aria-invalid")).toBe("true");
    expect(field("Timezone").getAttribute("aria-invalid")).toBe("true");
    for (const part of birthday()) expect(part.getAttribute("aria-invalid")).toBe("true");
    expect(screen.getByText("Birthday: enter the day, month and year.")).toBeTruthy();
    expect(field("Name").value).toBe("Typed");
    expect(toast.add).not.toHaveBeenCalled();
    await expectAccessible();
  });

  it("cancels without saving, and starts again from what's stored", async () => {
    render(<ProfileDetails {...ADA} />);
    await edit();
    await userEvent.type(field("Name"), " changed");
    await userEvent.click(screen.getByRole("button", { name: "Cancel" }));
    expect(updateProfile).not.toHaveBeenCalled();
    await edit();
    expect(field("Name").value).toBe("Ada");
  });
});
