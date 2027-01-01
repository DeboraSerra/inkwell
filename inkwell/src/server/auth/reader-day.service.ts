import "server-only";
import type { Db } from "@/types/server.type";
import { readerDay } from "./reader-day.rules";
import { findUserById } from "./user.model";

// Today for a reader, for services that only have their id.
export const getReaderDay = async (userId: string, db?: Db): Promise<Date> => readerDay(await findUserById(userId, db));
