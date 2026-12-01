import { describe, expect, it, vi } from "vitest";
import { isConnectionError, withDbRetry } from "./db";

describe("PostgreSQL / Neon connection retry", () => {
  it("recognizes transient PostgreSQL and Neon connection errors", () => {
    expect(isConnectionError({ code: "ECONNREFUSED" })).toBe(true);
    expect(isConnectionError({ code: "57P03" })).toBe(true);
    expect(isConnectionError({ code: "57P01" })).toBe(true);
    expect(isConnectionError({ code: "08006" })).toBe(true);
    expect(isConnectionError({ cause: { code: "08001" } })).toBe(true);
    expect(isConnectionError(new Error("Connection terminated unexpectedly"))).toBe(true);
    expect(isConnectionError(new Error("The endpoint is disabled"))).toBe(true);
  });

  it("does not treat unique constraint violations or domain errors as connection errors", () => {
    expect(isConnectionError({ code: "23505", message: "duplicate key value violates unique constraint" })).toBe(false);
    expect(isConnectionError(new Error("Lançamento não encontrado"))).toBe(false);
  });

  it("retries transient cold-start errors and succeeds when the database wakes up", async () => {
    const operation = vi
      .fn<() => Promise<string>>()
      .mockRejectedValueOnce(Object.assign(new Error("the database system is starting up"), { code: "57P03" }))
      .mockResolvedValueOnce("ok");

    const result = await withDbRetry(operation, 3, 1);

    expect(result).toBe("ok");
    expect(operation).toHaveBeenCalledTimes(2);
  });

  it("throws a safe friendly error without leaking credentials when all retries fail", async () => {
    const operation = vi.fn<() => Promise<string>>().mockRejectedValue(
      Object.assign(new Error("connect ECONNREFUSED postgres://secret:pass@ep-demo.neon.tech/db"), {
        code: "ECONNREFUSED",
      })
    );

    await expect(withDbRetry(operation, 2, 1)).rejects.toThrow(
      "Não foi possível conectar ao banco de dados PostgreSQL"
    );
    await expect(withDbRetry(operation, 2, 1)).rejects.not.toThrow(/secret:pass/);
    expect(operation).toHaveBeenCalledTimes(4);
  });

  it("rethrows non-connection errors immediately without retrying", async () => {
    const uniqueErr = Object.assign(new Error("duplicate key"), { code: "23505" });
    const operation = vi.fn<() => Promise<string>>().mockRejectedValue(uniqueErr);

    await expect(withDbRetry(operation, 3, 1)).rejects.toBe(uniqueErr);
    expect(operation).toHaveBeenCalledTimes(1);
  });
});
