import { act, render, screen } from "@testing-library/react";
import { expect, it } from "vitest";
import { Toasts } from "@/components/layout/Toasts";
import { toast } from "@/components/ui/toast";
import { expectAccessible } from "../a11y";

it("names a toast that has only a description", async () => {
  render(<Toasts />);
  act(() => {
    toast.add({ description: "Your series is added." });
  });
  expect((await screen.findByRole("dialog", { name: "Notification" })).textContent).toContain("Your series is added.");
  await expectAccessible();
});
