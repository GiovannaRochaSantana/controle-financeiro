import type { Request } from "express";
import { createServer, type Server } from "http";
import type { AddressInfo } from "net";
import { afterEach, describe, expect, it, vi } from "vitest";
import * as db from "./db";
import { createApp } from "./_core/app";
import { getSessionCookieOptions } from "./_core/cookies";

async function withServer(fn: (baseUrl: string) => Promise<void>) {
  const app = createApp();
  const server: Server = createServer(app);
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", () => resolve()));
  const { port } = server.address() as AddressInfo;
  try {
    await fn(`http://127.0.0.1:${port}`);
  } finally {
    await new Promise<void>((resolve, reject) =>
      server.close((err) => (err ? reject(err) : resolve()))
    );
  }
}

describe("Vercel deployment readiness: /api/health and HTTPS cookies", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("returns HTTP 200 when database is connected", async () => {
    vi.spyOn(db, "pingDatabase").mockResolvedValue(true);

    await withServer(async (baseUrl) => {
      const response = await fetch(`${baseUrl}/api/health`);
      const body = await response.json();

      expect(response.status).toBe(200);
      expect(body).toEqual({ ok: true, database: "connected" });
    });
  });

  it("returns HTTP 503 without leaking credentials when database is unavailable", async () => {
    vi.spyOn(db, "pingDatabase").mockResolvedValue(false);

    await withServer(async (baseUrl) => {
      const response = await fetch(`${baseUrl}/api/health`);
      const text = await response.text();
      const body = JSON.parse(text);

      expect(response.status).toBe(503);
      expect(body).toEqual({ ok: false, database: "unavailable" });
      expect(text).not.toContain("postgresql://");
      expect(text).not.toContain("DATABASE_URL");
    });
  });

  it("sets Secure, HttpOnly, SameSite=Lax cookies behind Vercel HTTPS proxy", () => {
    const req = {
      protocol: "http",
      headers: {
        "x-forwarded-proto": "https",
      },
    } as unknown as Request;

    expect(getSessionCookieOptions(req)).toEqual({
      httpOnly: true,
      path: "/",
      sameSite: "lax",
      secure: true,
    });
  });

  it("allows non-secure cookies on local HTTP development", () => {
    const req = {
      protocol: "http",
      headers: {},
    } as unknown as Request;

    expect(getSessionCookieOptions(req)).toEqual({
      httpOnly: true,
      path: "/",
      sameSite: "lax",
      secure: false,
    });
  });
});
