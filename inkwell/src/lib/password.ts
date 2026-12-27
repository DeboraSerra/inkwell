export const MIN_PASSWORD_LENGTH = 8;
export const WEAK_PASSWORD = `Use at least ${MIN_PASSWORD_LENGTH} characters for your password.`;
export const PASSWORDS_DIFFER = "The two passwords are different.";
export const TOO_MANY_ATTEMPTS = "Too many attempts. Wait a moment and try again.";

// Whether to say the two differ while they're typed: from the second one's first
// letter until they're the same. Once said, emptying the second doesn't hide it.
export const isRepeatWrong = (password: string, repeat: string, isShown: boolean) =>
  repeat !== password && (repeat !== "" || isShown);
