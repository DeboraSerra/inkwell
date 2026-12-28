import {
  inMemoryPersistence,
  setPersistence,
  signInWithEmailAndPassword,
  signOut as firebaseSignOut,
  updatePassword,
  type UserCredential,
} from "firebase/auth";
import { renewSession, signIn } from "@/server/auth/auth.controller";
import { auth } from "./firebase";

// Runs a Firebase sign-in (Google, email and password, …) and swaps the result
// for the server's httpOnly session cookie. The cookie is the source of truth,
// so Firebase's own browser session is kept in memory and dropped right away.
export async function signInWithFirebase(
  firebaseSignIn: () => Promise<UserCredential>,
  next?: string,
  details?: FormData,
) {
  await setPersistence(auth, inMemoryPersistence);
  const { user } = await firebaseSignIn();
  const idToken = await user.getIdToken();
  await firebaseSignOut(auth);
  return signIn(idToken, next, details);
}

// A sign-in from before the new password doesn't count any more, so it takes a new one.
async function signInAgain(email: string, password: string) {
  try {
    const { user } = await signInWithEmailAndPassword(auth, email, password);
    const { error } = await renewSession(await user.getIdToken());
    return !error;
  } catch {
    return false;
  }
}

// Changes the password straight with Firebase, so Inkwell's server never sees
// it. Signing in first proves the current one. Firebase then ends every session
// of the account, so this device signs in again; false means that part failed.
export async function changePassword(email: string, current: string, next: string) {
  await setPersistence(auth, inMemoryPersistence);
  const { user } = await signInWithEmailAndPassword(auth, email, current);
  try {
    await updatePassword(user, next);
    return await signInAgain(email, next);
  } finally {
    await firebaseSignOut(auth);
  }
}
