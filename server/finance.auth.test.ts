import { describe, expect, it } from "vitest";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";

function createPublicContext(): TrpcContext {
  return {
    user: null,
    req: { protocol: "https", headers: {} } as TrpcContext["req"],
    res: {} as TrpcContext["res"],
  };
}

describe("financial procedures", () => {
  it("does not expose transactions without an authenticated user", async () => {
    const caller = appRouter.createCaller(createPublicContext());

    await expect(caller.transactions.list()).rejects.toMatchObject({ code: "UNAUTHORIZED" });
  });

  it("does not allow updating a transaction without an authenticated user", async () => {
    const caller = appRouter.createCaller(createPublicContext());

    await expect(
      caller.transactions.update({
        id: 1,
        type: "expense",
        description: "Mercado",
        category: "Alimentação",
        amount: 50,
      })
    ).rejects.toMatchObject({ code: "UNAUTHORIZED" });
  });

  it("does not allow deleting a transaction without an authenticated user", async () => {
    const caller = appRouter.createCaller(createPublicContext());

    await expect(caller.transactions.delete({ id: 1 })).rejects.toMatchObject({
      code: "UNAUTHORIZED",
    });
  });

  it("does not expose the savings goal without an authenticated user", async () => {
    const caller = appRouter.createCaller(createPublicContext());

    await expect(caller.savings.goal()).rejects.toMatchObject({ code: "UNAUTHORIZED" });
  });

  it("does not allow updating savings target without an authenticated user", async () => {
    const caller = appRouter.createCaller(createPublicContext());

    await expect(caller.savings.updateTarget({ targetAmount: 20000 })).rejects.toMatchObject({
      code: "UNAUTHORIZED",
    });
  });

  it("does not allow resetting savings amount without an authenticated user", async () => {
    const caller = appRouter.createCaller(createPublicContext());

    await expect(caller.savings.resetAmount()).rejects.toMatchObject({
      code: "UNAUTHORIZED",
    });
  });
});
