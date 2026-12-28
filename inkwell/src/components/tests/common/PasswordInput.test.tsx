import { PasswordInput } from "@/components/common/FormFields/PasswordInput";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it, vi } from "vitest";
import { expectAccessible } from "../a11y";

it("shows and hides what's typed, without sending the form", async () => {
  const onSubmit = vi.fn();
  render(
    <form onSubmit={onSubmit}>
      <label htmlFor='password'>Password</label>
      <PasswordInput id='password' name='password' autoComplete='current-password' />
    </form>,
  );
  const input = screen.getByLabelText("Password") as HTMLInputElement;
  await userEvent.type(input, "correct horse");
  expect(input.type).toBe("password");
  await expectAccessible();
  await userEvent.click(screen.getByRole("button", { name: "Show password" }));
  expect(input.type).toBe("text");
  expect(input.value).toBe("correct horse");
  expect(input.autocomplete).toBe("current-password");
  await expectAccessible();
  await userEvent.click(screen.getByRole("button", { name: "Hide password" }));
  expect(input.type).toBe("password");
  expect(onSubmit).not.toHaveBeenCalled();
});
