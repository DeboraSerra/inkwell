import { render, screen } from "@testing-library/react";
import { expect, it } from "vitest";
import { Welcome } from "@/components/pages/welcome";
import { expectAccessible } from "../../a11y";

it("shows the library, with a room of its own for a tall window", async () => {
  const { container } = render(<Welcome />);
  expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("Inkwell");
  expect(screen.getByRole("img", { name: /library at night/ }).getAttribute("srcset")).toContain("objects.jpg");
  expect(container.querySelector("source")?.getAttribute("srcset")).toContain("shelves-tall.jpg");
  expect(screen.getByRole("link", { name: "Sign in" }).getAttribute("href")).toBe("/login");
  await expectAccessible();
});
