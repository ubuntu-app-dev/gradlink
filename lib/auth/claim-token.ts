import "server-only";
import { SignJWT, jwtVerify } from "jose";

/**
 * The claim token ties the registration steps to the ONE graduate record matched in step 1. It is signed and expires,
 * so the browser can't change which record it is claiming. It uses its own key (derived from SESSION_SECRET), so a
 * claim token can never be accepted as a sign-in session and vice versa.
 */
const TTL = "30m";

function key() {
  const secret = process.env.SESSION_SECRET;
  if (!secret || secret.length < 32) throw new Error("SESSION_SECRET must be at least 32 characters.");
  return new TextEncoder().encode(`${secret}:graduate-claim`);
}

export async function signClaimToken(graduateId: string): Promise<string> {
  return new SignJWT({ purpose: "claim" })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(graduateId)
    .setIssuedAt()
    .setExpirationTime(TTL)
    .sign(key());
}

/** The graduate id inside a valid, unexpired claim token; null otherwise. */
export async function readClaimToken(token: string): Promise<string | null> {
  try {
    const { payload } = await jwtVerify(token, key(), { algorithms: ["HS256"] });
    return payload.purpose === "claim" && typeof payload.sub === "string" ? payload.sub : null;
  } catch {
    return null;
  }
}
