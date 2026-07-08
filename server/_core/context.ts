import type { CreateExpressContextOptions } from "@trpc/server/adapters/express";
import type { User } from "../../drizzle/schema";
import { sdk } from "./sdk";
import { franchiseAuthService, type FranchiseSession } from "./franchiseAuth";
import { parse as parseCookieHeader } from "cookie";
import { FRANCHISE_COOKIE_NAME } from "@shared/const";

function parseCookies(cookieHeader: string | undefined) {
  if (!cookieHeader) {
    return new Map<string, string>();
  }
  const parsed = parseCookieHeader(cookieHeader);
  return new Map(Object.entries(parsed));
}

export type TrpcContext = {
  req: CreateExpressContextOptions["req"];
  res: CreateExpressContextOptions["res"];
  user: User | null;
  franchiseSession: FranchiseSession | null;
};

export async function createContext(
  opts: CreateExpressContextOptions
): Promise<TrpcContext> {
  let user: User | null = null;
  let franchiseSession: FranchiseSession | null = null;

  // Try franchise authentication first
  try {
    const cookies = parseCookies(opts.req.headers.cookie);
    const sessionCookie = cookies.get(FRANCHISE_COOKIE_NAME);
    franchiseSession = await franchiseAuthService.verifySession(sessionCookie);
  } catch (error) {
    // Franchise auth is optional
    franchiseSession = null;
  }

  // Fall back to OAuth authentication if no franchise session
  if (!franchiseSession) {
    try {
      user = await sdk.authenticateRequest(opts.req);
    } catch (error) {
      // Authentication is optional for public procedures.
      user = null;
    }
  }

  return {
    req: opts.req,
    res: opts.res,
    user,
    franchiseSession,
  };
}
