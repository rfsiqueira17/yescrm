import type { Express, Request, Response } from "express";
import { parse as parseCookieHeader } from "cookie";
import { franchiseAuthService, type FranchiseSession } from "./franchiseAuth";
import { FRANCHISE_COOKIE_NAME } from "@shared/const";

function parseCookies(cookieHeader: string | undefined) {
  if (!cookieHeader) {
    return new Map<string, string>();
  }

  const parsed = parseCookieHeader(cookieHeader);
  return new Map(Object.entries(parsed));
}

export function registerFranchiseRoutes(app: Express) {
  app.get("/api/franchise/me", async (req: Request, res: Response) => {
    try {
      const cookies = parseCookies(req.headers.cookie);
      const sessionCookie = cookies.get(FRANCHISE_COOKIE_NAME);
      const session = await franchiseAuthService.verifySession(sessionCookie);

      if (!session) {
        return res.status(401).json({ error: "Unauthorized" });
      }

      return res.json({
        franchiseId: session.franchiseId,
        email: session.email,
        role: session.role,
        accessId: session.accessId,
        schoolName: session.schoolName,
        vendorName: session.vendorName,
      });
    } catch (error) {
      console.error("[Franchise Auth] /me endpoint failed", error);
      return res.status(401).json({ error: "Unauthorized" });
    }
  });

  app.post("/api/franchise/logout", (req: Request, res: Response) => {
    try {
      franchiseAuthService.clearSessionCookie(res, req);
      return res.json({ success: true });
    } catch (error) {
      console.error("[Franchise Auth] logout endpoint failed", error);
      return res.status(500).json({ error: "Logout failed" });
    }
  });

  app.get("/api/franchise/vendors", async (req: Request, res: Response) => {
    try {
      const cookies = parseCookies(req.headers.cookie);
      const sessionCookie = cookies.get(FRANCHISE_COOKIE_NAME);
      const session = await franchiseAuthService.verifySession(sessionCookie);

      if (!session) {
        return res.status(401).json({ error: "Unauthorized" });
      }

      try {
        const { getDb } = await import("../db");
        const { franchiseAccesses } = await import("../../drizzle/schema");
        const { eq } = await import("drizzle-orm");

        const db = await getDb();
        if (!db) {
          return res.json([]);
        }

        const vendors = await db
          .select()
          .from(franchiseAccesses)
          .where(eq(franchiseAccesses.franchiseId, session.franchiseId));

        return res.json(
          vendors.map((v: any) => ({
            id: v.id,
            name: v.vendorName || v.email,
            vendorName: v.vendorName,
            email: v.email,
            role: v.role,
          }))
        );
      } catch (dbError) {
        console.warn("[Franchise Auth] Database query failed, returning empty array", dbError);
        return res.json([]);
      }
    } catch (error) {
      console.error("[Franchise Auth] /vendors endpoint failed", error);
      return res.status(500).json({ error: "Failed to fetch vendors" });
    }
  });
}
