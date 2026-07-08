import { FRANCHISE_COOKIE_NAME, ONE_YEAR_MS } from "@shared/const";
import type { Request, Response } from "express";
import { SignJWT, jwtVerify } from "jose";
import { ENV } from "./env";

export type FranchiseSession = {
  franchiseId: number;
  email: string;
  role?: "admin" | "vendedor";
  accessId?: number;
  vendorName?: string;
  schoolName?: string;
};

class FranchiseAuthService {
  private getSessionSecret() {
    const secret = ENV.cookieSecret;
    return new TextEncoder().encode(secret);
  }

  async createSessionToken(
    franchiseId: number,
    email: string,
    role?: "admin" | "vendedor",
    accessId?: number,
    vendorName?: string,
    schoolName?: string,
    expiresInMs: number = ONE_YEAR_MS
  ): Promise<string> {
    const issuedAt = Date.now();
    const expirationSeconds = Math.floor((issuedAt + expiresInMs) / 1000);
    const secretKey = this.getSessionSecret();

    return new SignJWT({
      franchiseId,
      email,
      role,
      accessId,
      vendorName,
      schoolName,
    })
      .setProtectedHeader({ alg: "HS256", typ: "JWT" })
      .setExpirationTime(expirationSeconds)
      .sign(secretKey);
  }

  async verifySession(
    cookieValue: string | undefined | null
  ): Promise<FranchiseSession | null> {
    if (!cookieValue) {
      return null;
    }

    try {
      const secretKey = this.getSessionSecret();
      const { payload } = await jwtVerify(cookieValue, secretKey, {
        algorithms: ["HS256"],
      });
      const { franchiseId, email, role, accessId } = payload as Record<string, unknown>;

      if (typeof franchiseId !== "number" || typeof email !== "string") {
        return null;
      }

      return {
        franchiseId,
        email,
        role: role as "admin" | "vendedor" | undefined,
        accessId: typeof accessId === "number" ? accessId : undefined,
      };
    } catch (error) {
      return null;
    }
  }

  async setSessionCookie(
    res: Response,
    franchiseId: number,
    email: string,
    req: Request,
    role?: "admin" | "vendedor",
    accessId?: number,
    vendorName?: string,
    schoolName?: string
  ): Promise<string> {
    const isSecure =
      req.protocol === "https" ||
      req.headers["x-forwarded-proto"] === "https";

    const token = await this.createSessionToken(franchiseId, email, role, accessId, vendorName, schoolName);

    res.cookie(FRANCHISE_COOKIE_NAME, token, {
      httpOnly: true,
      path: "/",
      sameSite: "none",
      secure: isSecure,
      maxAge: ONE_YEAR_MS,
    });

    return token;
  }

  clearSessionCookie(res: Response, req: Request) {
    const isSecure =
      req.protocol === "https" ||
      req.headers["x-forwarded-proto"] === "https";

    res.clearCookie(FRANCHISE_COOKIE_NAME, {
      httpOnly: true,
      path: "/",
      sameSite: "none",
      secure: isSecure,
    });
  }
}

export const franchiseAuthService = new FranchiseAuthService();
