import { getAuth, createClerkClient } from "@clerk/express";
import type { Request, Response, NextFunction } from "express";

const clerk = createClerkClient({ secretKey: process.env.CLERK_SECRET_KEY });

interface EmailCacheEntry {
  email: string;
  expiresAt: number;
}

const emailCache = new Map<string, EmailCacheEntry>();
const EMAIL_CACHE_TTL_MS = 5 * 60 * 1000;

const ADMIN_EMAILS = (process.env.ADMIN_EMAILS ?? "michael.craig@strinteg.com")
  .split(",")
  .map((e) => e.trim().toLowerCase());

const ALLOWED_DOMAIN = "@strinteg.com";

async function getUserEmail(userId: string): Promise<string> {
  const cached = emailCache.get(userId);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.email;
  }

  const user = await clerk.users.getUser(userId);

  // Prefer the primary email, but fall back to the first verified address
  // (and then to any address) — accounts created via invitation or OAuth can
  // transiently have no primaryEmailAddressId set, which previously resolved
  // to "" and incorrectly locked out legitimate @strinteg.com users.
  const primary = user.emailAddresses.find(
    (e) => e.id === user.primaryEmailAddressId,
  );
  const verified = user.emailAddresses.find(
    (e) => e.verification?.status === "verified",
  );
  const email =
    (primary ?? verified ?? user.emailAddresses[0])?.emailAddress?.trim() ?? "";

  // Never cache an empty result — a transient empty lookup used to be cached
  // forever, permanently 403-ing the user until the server restarted.
  if (email) {
    emailCache.set(userId, { email, expiresAt: Date.now() + EMAIL_CACHE_TTL_MS });
  }
  return email;
}

export function isAdminEmail(email: string): boolean {
  return ADMIN_EMAILS.includes(email.toLowerCase());
}

export async function requireStrintegEmail(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const auth = getAuth(req);
  if (!auth?.userId) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  let email: string;
  try {
    email = await getUserEmail(auth.userId);
  } catch (err) {
    // A Clerk API failure (bad/missing CLERK_SECRET_KEY, network issue) is a
    // server-side problem — surface it as 500, not as an access-denied error.
    req.log?.error({ err }, "Failed to look up user email from Clerk");
    res.status(500).json({ error: "Unable to verify your account right now. Please try again." });
    return;
  }

  if (!email.toLowerCase().endsWith(ALLOWED_DOMAIN)) {
    res.status(403).json({ error: "Access restricted to @strinteg.com email addresses" });
    return;
  }
  (req as any).userEmail = email;
  next();
}

export async function requireAdmin(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const email = (req as any).userEmail as string | undefined;
  if (!email || !isAdminEmail(email)) {
    res.status(403).json({ error: "Admin access required" });
    return;
  }
  next();
}

export { clerk as clerkBackendClient };
