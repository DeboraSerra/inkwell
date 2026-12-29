import { AudioLengthField } from "@/components/common/FormFields/AudioLengthField";
import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { expectAccessible } from "../a11y";

const submitWith = async (hours: string, minutes: string) => {
  let sent: FormData | undefined;
  render(
    <form
      onSubmit={(event) => {
        event.preventDefault();
        sent = new FormData(event.currentTarget);
      }}
    >
      <AudioLengthField />
    </form>,
  );
  if (hours) await userEvent.type(screen.getByLabelText("Hours"), hours);
  if (minutes) await userEvent.type(screen.getByLabelText("Minutes"), minutes);
  fireEvent.submit(
    screen.getByLabelText("Hours").closest("form") as HTMLFormElement,
  );
  return [sent?.get("audioHours"), sent?.get("audioMinutes")];
};

describe("AudioLengthField", () => {
  it("starts from the saved length", async () => {
    render(
      <AudioLengthField values={{ audioHours: "11", audioMinutes: "5" }} />,
    );
    expect((screen.getByLabelText("Hours") as HTMLInputElement).value).toBe(
      "11",
    );
    expect((screen.getByLabelText("Minutes") as HTMLInputElement).value).toBe(
      "5",
    );
    await expectAccessible();
  });

  it("sends both parts as typed", async () => {
    expect(await submitWith("11", "5")).toEqual(["11", "5"]);
  });

  it("fills an empty minutes part with 0", async () => {
    expect(await submitWith("11", "")).toEqual(["11", "0"]);
  });

  it("fills an empty hours part with 0", async () => {
    expect(await submitWith("", "45")).toEqual(["0", "45"]);
  });

  it("leaves both empty for no length", async () => {
    expect(await submitWith("", "")).toEqual(["", ""]);
  });

  describe("moving between the parts, as in a date", () => {
    const field = (label: string) => screen.getByLabelText(label) as HTMLInputElement;
    const values = () => [field("Hours").value, field("Minutes").value];

    it.each([":", " ", ".", "-", "/"])("goes on to the minutes after %j, which isn't typed", async (separator) => {
      render(<AudioLengthField values={{ audioMinutes: "30" }} />);
      await userEvent.type(field("Hours"), `11${separator}5`);
      // The minutes there are selected, so typing replaces them.
      expect(values()).toEqual(["11", "5"]);
    });

    it("ignores a separator in empty hours or in the minutes", async () => {
      render(<AudioLengthField />);
      await userEvent.type(field("Hours"), ":1");
      await userEvent.type(field("Minutes"), "0:5");
      expect(values()).toEqual(["1", "05"]);
    });

    it("leaves shortcuts alone, such as zooming out", () => {
      render(<AudioLengthField values={{ audioHours: "11" }} />);
      field("Hours").focus();
      expect(fireEvent.keyDown(field("Hours"), { key: "-", metaKey: true })).toBe(true);
      expect(document.activeElement).toBe(field("Hours"));
    });

    it("doesn't leave the hours by itself", async () => {
      render(<AudioLengthField />);
      await userEvent.type(field("Hours"), "105");
      expect(document.activeElement).toBe(field("Hours"));
      expect(values()).toEqual(["105", ""]);
    });

    it("goes back with Backspace only from empty minutes, deleting nothing", async () => {
      render(<AudioLengthField values={{ audioHours: "11", audioMinutes: "5" }} />);
      await userEvent.click(field("Minutes"));
      await userEvent.keyboard("{Backspace}");
      expect(document.activeElement).toBe(field("Minutes"));
      await userEvent.keyboard("{Backspace}");
      expect(document.activeElement).toBe(field("Hours"));
      expect(field("Hours").selectionStart).toBe(2);
      expect(values()).toEqual(["11", ""]);
    });

    it("stays in empty hours on Backspace", async () => {
      render(<AudioLengthField />);
      await userEvent.click(field("Hours"));
      await userEvent.keyboard("{Backspace}");
      expect(document.activeElement).toBe(field("Hours"));
    });
  });
});
