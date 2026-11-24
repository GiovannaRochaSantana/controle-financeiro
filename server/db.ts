import { and, desc, eq, sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/mysql2";
import { InsertPasswordResetToken, InsertTransaction, InsertUser, passwordResetTokens, savingsDeposits, savingsGoals, transactions, users } from "../drizzle/schema";
import { ENV } from './_core/env';

let _db: ReturnType<typeof drizzle> | null = null;

// Lazily create the drizzle instance so local tooling can run without a DB.
export async function getDb() {
  if (!_db && process.env.DATABASE_URL) {
    try {
      _db = drizzle(process.env.DATABASE_URL);
    } catch (error) {
      console.warn("[Database] Failed to connect:", error);
      _db = null;
    }
  }
  return _db;
}

function isConnectionError(err: unknown): boolean {
  if (!err) return false;
  const anyErr = err as { code?: string; cause?: { code?: string; message?: string }; message?: string };
  const code = anyErr.code || anyErr.cause?.code;
  const msg = `${anyErr.message || ""} ${anyErr.cause?.message || ""}`.toLowerCase();
  return (
    code === "ECONNREFUSED" ||
    code === "ETIMEDOUT" ||
    code === "EHOSTUNREACH" ||
    code === "ENETUNREACH" ||
    code === "PROTOCOL_CONNECTION_LOST" ||
    code === "ER_CON_COUNT_ERROR" ||
    msg.includes("econnrefused") ||
    msg.includes("etimedout") ||
    msg.includes("failed query") ||
    msg.includes("connection lost") ||
    msg.includes("connect econnrefused")
  );
}

export async function withDbRetry<T>(operation: () => Promise<T>, maxRetries = 3, initialDelayMs = 600): Promise<T> {
  let delay = initialDelayMs;
  let lastError: unknown;

  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      return await operation();
    } catch (err: unknown) {
      lastError = err;
      if (isConnectionError(err) && attempt < maxRetries) {
        console.warn(`[Database] Tentativa ${attempt}/${maxRetries} falhou ao conectar ao MySQL. Nova tentativa em ${delay}ms...`);
        await new Promise((resolve) => setTimeout(resolve, delay));
        delay *= 1.5;
        continue;
      }
      if (isConnectionError(err)) {
        throw new Error(
          "Não foi possível conectar ao banco de dados MySQL. Verifique se o container Docker está rodando ou aguarde alguns instantes para a inicialização."
        );
      }
      throw err;
    }
  }

  throw lastError;
}

export async function pingDatabase(): Promise<boolean> {
  try {
    const db = await getDb();
    if (!db) return false;
    await db.execute(sql`SELECT 1`);
    return true;
  } catch {
    return false;
  }
}

export async function upsertUser(user: InsertUser): Promise<void> {
  if (!user.openId) {
    throw new Error("User openId is required for upsert");
  }

  return withDbRetry(async () => {
    const db = await getDb();
    if (!db) {
      console.warn("[Database] Cannot upsert user: database not available");
      return;
    }

    try {
      const values: InsertUser = {
        openId: user.openId,
      };
      const updateSet: Record<string, unknown> = {};

      const textFields = ["name", "email", "loginMethod"] as const;
      type TextField = (typeof textFields)[number];

      const assignNullable = (field: TextField) => {
        const value = user[field];
        if (value === undefined) return;
        const normalized = value ?? null;
        values[field] = normalized;
        updateSet[field] = normalized;
      };

      textFields.forEach(assignNullable);

      if (user.lastSignedIn !== undefined) {
        values.lastSignedIn = user.lastSignedIn;
        updateSet.lastSignedIn = user.lastSignedIn;
      }
      if (user.role !== undefined) {
        values.role = user.role;
        updateSet.role = user.role;
      } else if (user.openId === ENV.ownerOpenId) {
        values.role = 'admin';
        updateSet.role = 'admin';
      }

      if (!values.lastSignedIn) {
        values.lastSignedIn = new Date();
      }

      if (Object.keys(updateSet).length === 0) {
        updateSet.lastSignedIn = new Date();
      }

      await db.insert(users).values(values).onDuplicateKeyUpdate({
        set: updateSet,
      });
    } catch (error) {
      console.error("[Database] Failed to upsert user:", error);
      throw error;
    }
  });
}

export async function getUserByOpenId(openId: string) {
  return withDbRetry(async () => {
    const db = await getDb();
    if (!db) {
      console.warn("[Database] Cannot get user: database not available");
      return undefined;
    }

    const result = await db.select().from(users).where(eq(users.openId, openId)).limit(1);
    return result.length > 0 ? result[0] : undefined;
  });
}

export async function getUserByEmail(email: string) {
  return withDbRetry(async () => {
    const db = await getDb();
    if (!db) {
      throw new Error("Database is not configured");
    }

    const result = await db.select().from(users).where(eq(users.email, email)).limit(1);
    return result[0];
  });
}

export async function createEmailUser(input: {
  openId: string;
  email: string;
  name: string;
  passwordHash: string;
}) {
  return withDbRetry(async () => {
    const db = await getDb();
    if (!db) {
      throw new Error("Database is not configured");
    }

    const [created] = await db.insert(users).values({
      openId: input.openId,
      email: input.email,
      name: input.name,
      passwordHash: input.passwordHash,
      loginMethod: "email",
    }).$returningId();

    const user = await getUserByOpenId(input.openId);
    if (!user || !created) throw new Error("User could not be created");
    return user;
  });
}

export async function getTransactionsByUser(userId: number) {
  return withDbRetry(async () => {
    const db = await getDb();
    if (!db) throw new Error("Database is not configured");
    return db
      .select()
      .from(transactions)
      .where(eq(transactions.userId, userId))
      .orderBy(desc(transactions.transactionDate), desc(transactions.createdAt));
  });
}

export async function createTransaction(input: Omit<InsertTransaction, "id" | "createdAt">) {
  return withDbRetry(async () => {
    const db = await getDb();
    if (!db) throw new Error("Database is not configured");
    const [created] = await db.insert(transactions).values(input).$returningId();
    if (!created) throw new Error("Transaction could not be created");
    const result = await db.select().from(transactions).where(eq(transactions.id, created.id)).limit(1);
    return result[0];
  });
}

export async function updateTransaction(input: {
  id: number;
  userId: number;
  type?: "income" | "expense";
  description?: string;
  category?: string;
  amountCents?: number;
  transactionDate?: Date;
}) {
  return withDbRetry(async () => {
    const db = await getDb();
    if (!db) throw new Error("Database is not configured");

    const [existing] = await db
      .select()
      .from(transactions)
      .where(and(eq(transactions.id, input.id), eq(transactions.userId, input.userId)))
      .limit(1);

    if (!existing) {
      throw new Error("Lançamento não encontrado ou permissão negada.");
    }

    const updateSet: Partial<InsertTransaction> = {};
    if (input.type !== undefined) updateSet.type = input.type;
    if (input.description !== undefined) updateSet.description = input.description;
    if (input.category !== undefined) updateSet.category = input.category;
    if (input.amountCents !== undefined) updateSet.amountCents = input.amountCents;
    if (input.transactionDate !== undefined) updateSet.transactionDate = input.transactionDate;

    await db.update(transactions).set(updateSet).where(eq(transactions.id, input.id));

    const [updated] = await db.select().from(transactions).where(eq(transactions.id, input.id)).limit(1);
    return updated;
  });
}

export async function deleteTransaction(input: { id: number; userId: number }) {
  return withDbRetry(async () => {
    const db = await getDb();
    if (!db) throw new Error("Database is not configured");

    const [existing] = await db
      .select()
      .from(transactions)
      .where(and(eq(transactions.id, input.id), eq(transactions.userId, input.userId)))
      .limit(1);

    if (!existing) {
      throw new Error("Lançamento não encontrado ou permissão negada.");
    }

    await db.delete(transactions).where(eq(transactions.id, input.id));
    return { success: true, id: input.id };
  });
}

export async function getOrCreateSavingsGoal(userId: number) {
  return withDbRetry(async () => {
    const db = await getDb();
    if (!db) throw new Error("Database is not configured");
    let [goal] = await db.select().from(savingsGoals).where(eq(savingsGoals.userId, userId)).limit(1);
    if (!goal) {
      await db.insert(savingsGoals).values({ userId });
      [goal] = await db.select().from(savingsGoals).where(eq(savingsGoals.userId, userId)).limit(1);
    }
    if (!goal) throw new Error("Savings goal could not be created");
    return goal;
  });
}

export async function addSavingsDeposit(input: { userId: number; goalId: number; amountCents: number }) {
  return withDbRetry(async () => {
    const db = await getDb();
    if (!db) throw new Error("Database is not configured");
    const [goal] = await db.select().from(savingsGoals).where(eq(savingsGoals.id, input.goalId)).limit(1);
    if (!goal || goal.userId !== input.userId) throw new Error("Savings goal not found");
    const [created] = await db.insert(savingsDeposits).values(input).$returningId();
    await db.update(savingsGoals).set({ currentAmountCents: goal.currentAmountCents + input.amountCents }).where(eq(savingsGoals.id, input.goalId));
    if (!created) throw new Error("Savings deposit could not be created");
    return getOrCreateSavingsGoal(input.userId);
  });
}

export async function updateSavingsGoalTarget(userId: number, targetAmountCents: number) {
  return withDbRetry(async () => {
    const db = await getDb();
    if (!db) throw new Error("Database is not configured");
    const goal = await getOrCreateSavingsGoal(userId);
    await db
      .update(savingsGoals)
      .set({ targetAmountCents, updatedAt: new Date() })
      .where(eq(savingsGoals.id, goal.id));
    return getOrCreateSavingsGoal(userId);
  });
}

export async function resetSavingsGoalAmount(userId: number) {
  return withDbRetry(async () => {
    const db = await getDb();
    if (!db) throw new Error("Database is not configured");
    const goal = await getOrCreateSavingsGoal(userId);
    await db
      .update(savingsGoals)
      .set({ currentAmountCents: 0, updatedAt: new Date() })
      .where(eq(savingsGoals.id, goal.id));
    await db
      .delete(savingsDeposits)
      .where(and(eq(savingsDeposits.userId, userId), eq(savingsDeposits.goalId, goal.id)));
    return getOrCreateSavingsGoal(userId);
  });
}

export async function createPasswordResetToken(input: {
  userId: number;
  token: string;
  expiresAt: Date;
}) {
  return withDbRetry(async () => {
    const db = await getDb();
    if (!db) throw new Error("Database is not configured");

    await db.insert(passwordResetTokens).values({
      userId: input.userId,
      token: input.token,
      expiresAt: input.expiresAt,
    });

    return getPasswordResetToken(input.token);
  });
}

export async function getPasswordResetToken(token: string) {
  return withDbRetry(async () => {
    const db = await getDb();
    if (!db) throw new Error("Database is not configured");

    const result = await db
      .select()
      .from(passwordResetTokens)
      .where(eq(passwordResetTokens.token, token))
      .limit(1);

    return result[0];
  });
}

export async function markPasswordResetTokenAsUsed(id: number) {
  return withDbRetry(async () => {
    const db = await getDb();
    if (!db) throw new Error("Database is not configured");

    await db
      .update(passwordResetTokens)
      .set({ usedAt: new Date() })
      .where(eq(passwordResetTokens.id, id));
  });
}

export async function updateUserPassword(userId: number, passwordHash: string) {
  return withDbRetry(async () => {
    const db = await getDb();
    if (!db) throw new Error("Database is not configured");

    await db
      .update(users)
      .set({ passwordHash, updatedAt: new Date() })
      .where(eq(users.id, userId));
  });
}

