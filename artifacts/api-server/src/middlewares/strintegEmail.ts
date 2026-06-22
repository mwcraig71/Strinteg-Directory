import { getAuth, createClerkClient } from "@clerk/express";
import type { Request, Response, NextFunction } from "express";

const clerk = createClerkClient({ secretKey: process.env.CLERK_SECRET_KEY });

const emailCache = new Map<string, string>();

const ADMIN_EMAILS = (process.env.ADMIN_EMAILS ?? "michael.craig@strinteg.com")
  .split(",")
  .map((e) => e.trim().toLowerCase());

const ALLOWED_DOMAIN = "@strinteg.com";

async function getUserEmail(userId: string): Promise<string> {
  if (emailCache.has(userId)) {
    return emailCache.get(userId)!;
  }
  const user = await clerk.users.getUser(userId);
  const email =
    user.emailAddresses.find((e) => e.id === user.primaryEmailAddressId)
      ?.emailAddress ?? "";
  emailCache.set(userId, email);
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

  try {
    const email = await getUserEmail(auth.userId);
    if (!email.toLowerCase().endsWith(ALLOWED_DOMAIN)) {
      res.status(403).json({ error: "Access restricted to @strinteg.com email addresses" });
      return;
    }
    (req as any).userEmail = email;
    next();
  } catch {
    res.status(401).json({ error: "Unauthorized" });
  }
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
