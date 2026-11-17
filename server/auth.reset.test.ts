import { beforeEach, describe, expect, it, vi } from "vitest";
import { appRouter, hashPassword, verifyPassword } from "./routers";
import * as db from "./db";
import type { TrpcContext } from "./_core/context";

function createPublicContext(): TrpcContext {
  return {
    user: null,
    req: { protocol: "https", headers: {} } as TrpcContext["req"],
    res: {} as TrpcContext["res"],
  };
}

describe("auth password reset", () => {
  const caller = appRouter.createCaller(createPublicContext());

  beforeEach(() => {
    vi.restoreAllMocks();
  });

  describe("auth.requestPasswordReset", () => {
    it("returns a generic success message even if email does not exist", async () => {
      vi.spyOn(db, "getUserByEmail").mockResolvedValue(undefined);

      const result = await caller.auth.requestPasswordReset({
        email: "naoexiste@exemplo.com",
      });

      expect(result.success).toBe(true);
      expect(result.message).toContain("instruções para redefinição foram enviadas");
      expect(result.resetToken).toBeUndefined();
    });

    it("creates a reset token when email is found", async () => {
      const mockUser = {
        id: 42,
        openId: "email_abc123",
        name: "Maria Silva",
        email: "maria@exemplo.com",
        passwordHash: hashPassword("senha-antiga-123"),
        loginMethod: "email",
        role: "user" as const,
        createdAt: new Date(),
        updatedAt: new Date(),
        lastSignedIn: new Date(),
      };

      vi.spyOn(db, "getUserByEmail").mockResolvedValue(mockUser);
      const createTokenSpy = vi.spyOn(db, "createPasswordResetToken").mockResolvedValue({
        id: 1,
        userId: 42,
        token: "tokenteste123",
        expiresAt: new Date(Date.now() + 30 * 60 * 1000),
        usedAt: null,
        createdAt: new Date(),
      });

      const result = await caller.auth.requestPasswordReset({
        email: "maria@exemplo.com",
      });

      expect(result.success).toBe(true);
      expect(createTokenSpy).toHaveBeenCalledTimes(1);
      expect(createTokenSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          userId: 42,
          token: expect.any(String),
          expiresAt: expect.any(Date),
        })
      );
      expect(result.resetToken).toBeDefined();
    });
  });

  describe("auth.verifyResetToken", () => {
    it("returns valid: false when token is not found", async () => {
      vi.spyOn(db, "getPasswordResetToken").mockResolvedValue(undefined);

      const result = await caller.auth.verifyResetToken({ token: "token-invalido" });
      expect(result.valid).toBe(false);
    });

    it("returns valid: false when token is already used", async () => {
      vi.spyOn(db, "getPasswordResetToken").mockResolvedValue({
        id: 1,
        userId: 42,
        token: "token-usado",
        expiresAt: new Date(Date.now() + 10000),
        usedAt: new Date(),
        createdAt: new Date(),
      });

      const result = await caller.auth.verifyResetToken({ token: "token-usado" });
      expect(result.valid).toBe(false);
    });

    it("returns valid: false when token is expired", async () => {
      vi.spyOn(db, "getPasswordResetToken").mockResolvedValue({
        id: 1,
        userId: 42,
        token: "token-expirado",
        expiresAt: new Date(Date.now() - 5000),
        usedAt: null,
        createdAt: new Date(),
      });

      const result = await caller.auth.verifyResetToken({ token: "token-expirado" });
      expect(result.valid).toBe(false);
    });

    it("returns valid: true when token is valid and active", async () => {
      vi.spyOn(db, "getPasswordResetToken").mockResolvedValue({
        id: 1,
        userId: 42,
        token: "token-valido",
        expiresAt: new Date(Date.now() + 1000 * 60 * 20),
        usedAt: null,
        createdAt: new Date(),
      });

      const result = await caller.auth.verifyResetToken({ token: "token-valido" });
      expect(result.valid).toBe(true);
    });
  });

  describe("auth.resetPassword", () => {
    it("rejects when token is invalid or expired", async () => {
      vi.spyOn(db, "getPasswordResetToken").mockResolvedValue(undefined);

      await expect(
        caller.auth.resetPassword({
          token: "token-invalido",
          password: "nova-senha-123",
        })
      ).rejects.toMatchObject({
        code: "BAD_REQUEST",
        message: "Token de recuperação inválido ou expirado.",
      });
    });

    it("successfully resets user password and marks token as used", async () => {
      const mockRecord = {
        id: 10,
        userId: 42,
        token: "token-valido-123",
        expiresAt: new Date(Date.now() + 1000 * 60 * 30),
        usedAt: null,
        createdAt: new Date(),
      };

      vi.spyOn(db, "getPasswordResetToken").mockResolvedValue(mockRecord);
      const updatePasswordSpy = vi.spyOn(db, "updateUserPassword").mockResolvedValue(undefined);
      const markUsedSpy = vi.spyOn(db, "markPasswordResetTokenAsUsed").mockResolvedValue(undefined);

      const result = await caller.auth.resetPassword({
        token: "token-valido-123",
        password: "nova-senha-segura-456",
      });

      expect(result.success).toBe(true);
      expect(updatePasswordSpy).toHaveBeenCalledWith(42, expect.any(String));
      expect(markUsedSpy).toHaveBeenCalledWith(10);

      // Checa se o hash gravado é válido para a nova senha e inválido para a antiga
      const savedHash = updatePasswordSpy.mock.calls[0][1];
      expect(verifyPassword("nova-senha-segura-456", savedHash)).toBe(true);
      expect(verifyPassword("senha-errada", savedHash)).toBe(false);
    });
  });
});

