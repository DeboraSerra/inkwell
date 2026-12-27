import "server-only";
import { findUserById } from "@/server/auth/user.model";
import type { Tx } from "@/types/server.type";
import type { BookChange } from "@/types/tbr.type";
import * as tbrEventModel from "./tbr-event.model";
import { dayIn, tbrChange } from "./tbr.rules";

// Records what changes to the reader's books did to their TBR, on the reader's
// day. In the same transaction as the changes, so there's never one without the
// other. Changes that don't touch the TBR are left out, and cost no query.
export async function recordTbrChanges(userId: string, changes: BookChange[], tx: Tx) {
  const rows = changes.flatMap(({ userBookId, before, after }) => {
    const change = tbrChange(before, after);
    // A removed book has no row left to point at.
    return change ? [{ ...change, userBookId: after ? userBookId : null }] : [];
  });
  if (rows.length === 0) return;
  const user = await findUserById(userId, tx);
  const date = dayIn(user?.timeZone ?? null);
  await tbrEventModel.createTbrEvents(userId, rows.map((row) => ({ ...row, date })), tx);
}
