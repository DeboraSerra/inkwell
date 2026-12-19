import { z } from "zod";

// Turning the public wishlist link on or off (8.2f).
export const wishlistShareSchema = z.object({ makePublic: z.boolean() });
