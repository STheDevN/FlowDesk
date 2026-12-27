import crypto from "crypto";
import { cookies } from "next/headers";
import { safeEqual } from "@/lib/crypto";

const OAUTH_COOKIE_MAX_AGE = 60 * 10; // 10 minutes

export function getAppBaseUrl(): string {
  return (process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000").replace(/\/+$/, "");
}

function getStateCookieName(provider: string): string {
  return `fd_oauth_state_${provider.toLowerCase()}`;
}

function getPkceCookieName(provider: string): string {
  return `fd_oauth_pkce_${provider.toLowerCase()}`;
}

export interface OAuthChallenge {
  state: string;
  codeVerifier?: string;
  codeChallenge?: string;
}

/**
 * Creates a cryptographically random OAuth `state` (and optional PKCE S256 challenge),
 * storing secrets in HttpOnly SameSite=Lax cookies for verification in the callback route.
 */
export async function createOAuthChallenge(
  provider: string,
  options?: { usePkce?: boolean }
): Promise<OAuthChallenge> {
  const cookieStore = await cookies();
  const secure = process.env.NODE_ENV === "production";
  const state = crypto.randomBytes(24).toString("base64url");

  cookieStore.set(getStateCookieName(provider), state, {
    httpOnly: true,
    sameSite: "lax",
    secure,
    path: "/",
    maxAge: OAUTH_COOKIE_MAX_AGE,
  });

  if (options?.usePkce) {
    const codeVerifier = crypto.randomBytes(32).toString("base64url");
    const codeChallenge = crypto
      .createHash("sha256")
      .update(codeVerifier)
      .digest("base64url");

    cookieStore.set(getPkceCookieName(provider), codeVerifier, {
      httpOnly: true,
      sameSite: "lax",
      secure,
      path: "/",
      maxAge: OAUTH_COOKIE_MAX_AGE,
    });

    return { state, codeVerifier, codeChallenge };
  }

  return { state };
}

/**
 * Validates and consumes the OAuth `state` cookie (and optional PKCE verifier).
 * Throws an Error if state is missing or does not match (CSRF protection).
 */
export async function consumeOAuthChallenge(
  provider: string,
  returnedState: string | null
): Promise<{ codeVerifier?: string }> {
  const cookieStore = await cookies();
  const stateCookieName = getStateCookieName(provider);
  const pkceCookieName = getPkceCookieName(provider);

  const expectedState = cookieStore.get(stateCookieName)?.value;
  const codeVerifier = cookieStore.get(pkceCookieName)?.value;

  // Always clear one-time cookies immediately
  cookieStore.delete(stateCookieName);
  if (codeVerifier !== undefined) {
    cookieStore.delete(pkceCookieName);
  }

  if (!returnedState || !expectedState || !safeEqual(expectedState, returnedState)) {
    throw new Error("invalid_state");
  }

  return { codeVerifier };
}
