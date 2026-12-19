// The public wishlist link's secret (8.2f). Pure, so it's unit-tested without
// a database.

// 24 random bytes as base64url: 32 characters, too many to guess.
export const SHARE_TOKEN_BYTES = 24;
const SHARE_TOKEN = /^[\w-]{32}$/;

// Anything that can't be a token is not found without asking the database.
export const isShareToken = (value: string) => SHARE_TOKEN.test(value);

// Whose wishlist the public page names: the reader's name, else their email
// without the provider ("ada" for ada@example.com).
export const ownerDisplayName = (name: string | null, email: string) => name?.trim() || email.split("@")[0] || email;

// The link a reader sends: their app's own address, then the token.
export const wishlistPath = (token: string) => `/wishlist/${token}`;
