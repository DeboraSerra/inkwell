import { expect, it, vi } from "vitest";
import { listPublishedReads } from "@/server/publishers/publishers.model";

vi.mock("@/server/publishers/publishers.model");

const { getPublishers } = await import("@/server/publishers/publishers.service");
const read = (own: string | null, publisher: string | null, guessedPublisher: string | null, rating?: number) => ({
  id: "r1",
  review: rating ? { rating } : null,
  userBook: { id: "b1", coverUrl: "https://a/own.jpg", publisher: own, book: { title: "Dune", coverUrl: "https://a/catalog.jpg", authors: ["Mia Gold"], publisher, guessedPublisher } },
});

it("counts a past year's reads by the publisher shown, never the author", async () => {
  vi.mocked(listPublishedReads).mockResolvedValue([read(null, "Tor", null), read("Tor Books", "Orbit", null), read(null, null, "Tor"), read(null, "Mia Gold", null), read(null, null, null)]);
  await expect(getPublishers("user-1", 2025)).resolves.toEqual([
    { name: "Tor", count: 3, finished: [{ id: "b1", title: "Dune", coverUrl: "https://a/own.jpg", readId: "r1", times: 3 }] },
    { name: null, count: 2, finished: [{ id: "b1", title: "Dune", coverUrl: "https://a/own.jpg", readId: "r1", times: 2 }] },
  ]);
  expect(listPublishedReads).toHaveBeenCalledWith("user-1", new Date("2025-01-01"), expect.any(Date));
});

it("puts the best rated of those with as many books first", async () => {
  vi.mocked(listPublishedReads).mockResolvedValue([read("Avon", null, null), read("Orbit", null, null, 6), read("Tor", null, null, 9)]);
  expect((await getPublishers("user-1", 2025)).map(({ name }) => name)).toEqual(["Tor", "Orbit", "Avon"]);
});
