import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it, vi } from "vitest";
import { RatingOfferContext } from "@/components/contexts/RatingOfferContext";
import type { BookFormat } from "@/generated/prisma/enums";
import { useOfferRating } from "@/hooks/use-offer-rating";

vi.mock("@/server/reviews/reviews.controller", () => ({ saveRatings: vi.fn() }));

const Finish = ({ owned = ["EBOOK"] }: { owned?: BookFormat[] }) => {
  const offer = useOfferRating();
  return (
    <button type='button' onClick={() => offer({ id: "r1", title: "Emma", owned })}>
      Finish
    </button>
  );
};

it("offers to rate a finished book, which can be left for later", async () => {
  render(<RatingOfferContext><Finish /></RatingOfferContext>);
  expect(screen.queryByRole("dialog")).toBeNull();
  await userEvent.click(screen.getByRole("button", { name: "Finish" }));
  expect(screen.getByRole("dialog", { name: "Emma" })).toBeTruthy();
  await userEvent.click(screen.getByRole("button", { name: "Not now" }));
  await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
});

it("asks which format it was read in when several are owned", async () => {
  render(<RatingOfferContext><Finish owned={["EBOOK", "AUDIO"]} /></RatingOfferContext>);
  await userEvent.click(screen.getByRole("button", { name: "Finish" }));
  expect(screen.getAllByRole("checkbox", { checked: false })).toHaveLength(3);
});

it("offers nothing outside the app", async () => {
  render(<Finish />);
  await userEvent.click(screen.getByRole("button", { name: "Finish" }));
  expect(screen.queryByRole("dialog")).toBeNull();
});
