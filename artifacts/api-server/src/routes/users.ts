import { Router } from "express";
import {
  requireStrintegEmail,
  requireAdmin,
  isAdminEmail,
  clerkBackendClient,
} from "../middlewares/strintegEmail";

const router = Router();

router.get("/me", requireStrintegEmail, (req, res) => {
  const email = (req as any).userEmail as string;
  res.json({
    email,
    isAdmin: isAdminEmail(email),
  });
});

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

router.post("/users/invite", requireStrintegEmail, requireAdmin, async (req, res) => {
  const email: unknown = req.body?.email;
  if (typeof email !== "string" || !EMAIL_RE.test(email)) {
    res.status(400).json({ error: "Invalid email address" });
    return;
  }
  if (!email.toLowerCase().endsWith("@strinteg.com")) {
    res.status(400).json({ error: "Can only invite @strinteg.com email addresses" });
    return;
  }

  try {
    const domains = (process.env.REPLIT_DOMAINS ?? "").split(",");
    const appDomain = domains[0]?.trim();
    const redirectUrl = appDomain ? `https://${appDomain}/sign-up` : undefined;

    await clerkBackendClient.invitations.createInvitation({
      emailAddress: email,
      ...(redirectUrl ? { redirectUrl } : {}),
    });

    res.json({ success: true, message: `Invitation sent to ${email}` });
  } catch (err: any) {
    req.log.error({ err }, "Failed to send invitation");
    const clerkError = err?.errors?.[0]?.longMessage ?? err?.errors?.[0]?.message;
    res.status(400).json({ error: clerkError ?? "Failed to send invitation" });
  }
});

export default router;
