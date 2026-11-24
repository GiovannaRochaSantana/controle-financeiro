import { COOKIE_NAME, ONE_YEAR_MS } from "@shared/const";
import { createHash, randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import { TRPCError } from "@trpc/server";
import { z } from "zod";
import * as db from "./db";
import { getSessionCookieOptions } from "./_core/cookies";
import { sdk } from "./_core/sdk";
import { systemRouter } from "./_core/systemRouter";
import { protectedProcedure, publicProcedure, router } from "./_core/trpc";

const credentialsSchema = z.object({
  email: z.string().trim().toLowerCase().email("Digite um email válido."),
  password: z.string().min(6, "A senha precisa ter pelo menos 6 caracteres."),
});

const registerSchema = credentialsSchema.extend({
  name: z.string().trim().min(2, "Digite seu nome."),
});

const requestResetSchema = z.object({
  email: z.string().trim().toLowerCase().email("Digite um email válido."),
});

const resetPasswordSchema = z.object({
  token: z.string().min(1, "Token de recuperação é obrigatório."),
  password: z.string().min(6, "A senha precisa ter pelo menos 6 caracteres."),
});


const transactionInputSchema = z.object({
  type: z.enum(["income", "expense"]),
  description: z.string().trim().min(1).max(180),
  category: z.string().trim().min(1).max(80),
  amount: z.number().positive().max(100000000),
  date: z.string().optional(),
});

const updateTransactionInputSchema = z.object({
  id: z.number().int().positive(),
  type: z.enum(["income", "expense"]),
  description: z.string().trim().min(1).max(180),
  category: z.string().trim().min(1).max(80),
  amount: z.number().positive().max(100000000),
  date: z.string().optional(),
});

const depositInputSchema = z.object({
  amount: z.number().positive().max(100000000),
});

const updateSavingsTargetSchema = z.object({
  targetAmount: z.number().positive("A meta precisa ser maior que zero.").max(100000000),
});

export function hashPassword(password: string) {
  const salt = randomBytes(16).toString("hex");
  const derivedKey = scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${derivedKey}`;
}

export function verifyPassword(password: string, storedHash: string) {
  const [salt, key] = storedHash.split(":");
  if (!salt || !key) return false;
  const derivedKey = scryptSync(password, salt, 64);
  const storedKey = Buffer.from(key, "hex");
  return storedKey.length === derivedKey.length && timingSafeEqual(storedKey, derivedKey);
}

function emailOpenId(email: string) {
  return `email_${createHash("sha256").update(email).digest("hex").slice(0, 58)}`;
}

function publicUser<T extends Record<string, any>>(user: T) {
  const { passwordHash: _passwordHash, ...safeUser } = user;
  return safeUser;
}

export const appRouter = router({
    // if you need to use socket.io, read and register route in server/_core/index.ts, all api should start with '/api/' so that the gateway can route correctly
  system: systemRouter,
  auth: router({
    me: publicProcedure.query(opts => (opts.ctx.user ? publicUser(opts.ctx.user) : null)),
    register: publicProcedure.input(registerSchema).mutation(async ({ input, ctx }) => {
      let existing;
      try {
        existing = await db.getUserByEmail(input.email);
      } catch (err: any) {
        console.error("[Auth] Database error checking existing email:", err);
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: err?.message?.includes("banco de dados")
            ? err.message
            : "O banco de dados ainda está inicializando ou não está acessível. Aguarde alguns instantes e tente novamente.",
        });
      }

      if (existing) {
        throw new TRPCError({ code: "CONFLICT", message: "Este email já está cadastrado." });
      }

      let user;
      try {
        user = await db.createEmailUser({
          openId: emailOpenId(input.email),
          email: input.email,
          name: input.name,
          passwordHash: hashPassword(input.password),
        });
      } catch (err: any) {
        console.error("[Auth] Database error creating user:", err);
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: err?.message?.includes("banco de dados")
            ? err.message
            : "Não foi possível criar o usuário no momento. Tente novamente em instantes.",
        });
      }

      const token = await sdk.createSessionToken(user.openId, { name: user.name ?? input.email });
      ctx.res.cookie(COOKIE_NAME, token, { ...getSessionCookieOptions(ctx.req), maxAge: ONE_YEAR_MS });
      return publicUser(user);
    }),
    login: publicProcedure.input(credentialsSchema).mutation(async ({ input, ctx }) => {
      let user;
      try {
        user = await db.getUserByEmail(input.email);
      } catch (err: any) {
        console.error("[Auth] Database error during login:", err);
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: err?.message?.includes("banco de dados")
            ? err.message
            : "O banco de dados ainda está inicializando ou não está acessível. Aguarde alguns instantes e tente novamente.",
        });
      }

      if (!user?.passwordHash || !verifyPassword(input.password, user.passwordHash)) {
        throw new TRPCError({ code: "UNAUTHORIZED", message: "Email ou senha incorretos." });
      }

      const token = await sdk.createSessionToken(user.openId, { name: user.name ?? input.email });
      ctx.res.cookie(COOKIE_NAME, token, { ...getSessionCookieOptions(ctx.req), maxAge: ONE_YEAR_MS });
      return publicUser(user);
    }),
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      return {
        success: true,
      } as const;
    }),
    requestPasswordReset: publicProcedure.input(requestResetSchema).mutation(async ({ input }) => {
      const user = await db.getUserByEmail(input.email);
      if (!user) {
        return {
          success: true,
          message: "Se este email estiver cadastrado, as instruções para redefinição foram enviadas.",
        };
      }

      const token = randomBytes(32).toString("hex");
      const expiresAt = new Date(Date.now() + 30 * 60 * 1000); // 30 minutos

      await db.createPasswordResetToken({
        userId: user.id,
        token,
        expiresAt,
      });

      console.log(`[Auth] Link de recuperação para ${user.email}: /reset-password?token=${token}`);

      return {
        success: true,
        message: "Instruções enviadas com sucesso. Verifique seu email para redefinir a senha.",
        resetToken: process.env.NODE_ENV !== "production" ? token : undefined,
      };
    }),
    verifyResetToken: publicProcedure
      .input(z.object({ token: z.string().min(1) }))
      .query(async ({ input }) => {
        const resetRecord = await db.getPasswordResetToken(input.token);
        if (!resetRecord || resetRecord.usedAt || new Date() > new Date(resetRecord.expiresAt)) {
          return { valid: false };
        }
        return { valid: true };
      }),
    resetPassword: publicProcedure.input(resetPasswordSchema).mutation(async ({ input }) => {
      const resetRecord = await db.getPasswordResetToken(input.token);
      if (!resetRecord || resetRecord.usedAt || new Date() > new Date(resetRecord.expiresAt)) {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: "Token de recuperação inválido ou expirado.",
        });
      }

      const newHash = hashPassword(input.password);
      await db.updateUserPassword(resetRecord.userId, newHash);
      await db.markPasswordResetTokenAsUsed(resetRecord.id);

      return {
        success: true,
        message: "Senha atualizada com sucesso! Você já pode entrar com a nova senha.",
      };
    }),
  }),
  transactions: router({
    list: protectedProcedure.query(({ ctx }) => db.getTransactionsByUser(ctx.user.id)),
    create: protectedProcedure.input(transactionInputSchema).mutation(({ input, ctx }) => db.createTransaction({
      userId: ctx.user.id,
      type: input.type,
      description: input.description,
      category: input.category,
      amountCents: Math.round(input.amount * 100),
      transactionDate: input.date ? new Date(input.date + "T12:00:00") : new Date(),
    })),
    update: protectedProcedure.input(updateTransactionInputSchema).mutation(({ input, ctx }) => db.updateTransaction({
      id: input.id,
      userId: ctx.user.id,
      type: input.type,
      description: input.description,
      category: input.category,
      amountCents: Math.round(input.amount * 100),
      transactionDate: input.date ? new Date(input.date + "T12:00:00") : undefined,
    })),
    delete: protectedProcedure.input(z.object({ id: z.number().int().positive() })).mutation(({ input, ctx }) => db.deleteTransaction({
      id: input.id,
      userId: ctx.user.id,
    })),
  }),
  savings: router({
    goal: protectedProcedure.query(({ ctx }) => db.getOrCreateSavingsGoal(ctx.user.id)),
    deposit: protectedProcedure.input(depositInputSchema).mutation(async ({ input, ctx }) => {
      const goal = await db.getOrCreateSavingsGoal(ctx.user.id);
      return db.addSavingsDeposit({
        userId: ctx.user.id,
        goalId: goal.id,
        amountCents: Math.round(input.amount * 100),
      });
    }),
    updateTarget: protectedProcedure.input(updateSavingsTargetSchema).mutation(async ({ input, ctx }) => {
      return db.updateSavingsGoalTarget(ctx.user.id, Math.round(input.targetAmount * 100));
    }),
    resetAmount: protectedProcedure.mutation(async ({ ctx }) => {
      return db.resetSavingsGoalAmount(ctx.user.id);
    }),
  }),
});

export type AppRouter = typeof appRouter;
