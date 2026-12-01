import "dotenv/config";
import { eq } from "drizzle-orm";
import { closeDb, getDb } from "./db";
import { hashPassword } from "./routers";
import { savingsDeposits, savingsGoals, transactions, users } from "../drizzle/schema";

async function runSeed() {
  console.log("🌱 Iniciando o seed do banco de dados...");

  const db = await getDb();
  if (!db) {
    console.error("❌ Não foi possível conectar ao banco de dados.");
    console.error("👉 Certifique-se de que o PostgreSQL está rodando e a DATABASE_URL no .env está correta.");
    console.error("   Exemplo: docker compose up -d");
    process.exit(1);
  }

  // 1. Criar ou obter usuário de demonstração
  const demoEmail = "demo@editorial.com";
  let demoUser = (await db.select().from(users).where(eq(users.email, demoEmail)).limit(1))[0];

  if (!demoUser) {
    console.log(`👤 Criando usuário de demonstração: ${demoEmail}`);
    await db.insert(users).values({
      openId: "email_demo_editorial_swiss_finance",
      name: "Lucas Mendes",
      email: demoEmail,
      passwordHash: hashPassword("senha123"),
      loginMethod: "email",
      role: "user",
    });

    demoUser = (await db.select().from(users).where(eq(users.email, demoEmail)).limit(1))[0];
  } else {
    console.log(`ℹ️ Usuário de demonstração já existe: ${demoEmail}`);
  }

  if (!demoUser) {
    throw new Error("Falha ao obter o usuário de demonstração.");
  }

  // 2. Criar ou atualizar Meta de Reserva (Cofrinho)
  const existingGoal = (await db.select().from(savingsGoals).where(eq(savingsGoals.userId, demoUser.id)).limit(1))[0];
  let goalId: number;

  if (!existingGoal) {
    console.log("🎯 Criando meta da 'Reserva de tranquilidade'...");
    await db.insert(savingsGoals).values({
      userId: demoUser.id,
      name: "Reserva de tranquilidade",
      targetAmountCents: 1500000, // R$ 15.000,00
      currentAmountCents: 450000, // R$ 4.500,00
    });

    const newGoal = (await db.select().from(savingsGoals).where(eq(savingsGoals.userId, demoUser.id)).limit(1))[0];
    goalId = newGoal.id;

    await db.insert(savingsDeposits).values([
      { userId: demoUser.id, goalId, amountCents: 200000, createdAt: new Date("2026-09-15T10:00:00Z") },
      { userId: demoUser.id, goalId, amountCents: 150000, createdAt: new Date("2026-10-15T11:00:00Z") },
      { userId: demoUser.id, goalId, amountCents: 100000, createdAt: new Date("2026-11-10T14:30:00Z") },
    ]);
  } else {
    goalId = existingGoal.id;
  }

  // 3. Criar transações de demonstração (se o usuário não tiver transações)
  const userTransactions = await db.select().from(transactions).where(eq(transactions.userId, demoUser.id)).limit(1);

  if (userTransactions.length === 0) {
    console.log("💳 Inserindo transações realistas de demonstração...");

    const seedTransactions = [
      // Mês Atual (Novembro 2026)
      { type: "income" as const, description: "Salário Mensal — Consultoria", category: "Salário", amountCents: 850000, date: "2026-11-05T09:00:00Z" },
      { type: "income" as const, description: "Projeto Freelance UI/UX", category: "Freelance", amountCents: 240000, date: "2026-11-12T16:00:00Z" },
      { type: "income" as const, description: "Rendimentos Tesouro Selic", category: "Investimentos", amountCents: 38500, date: "2026-11-15T11:00:00Z" },
      { type: "expense" as const, description: "Aluguel & Condomínio", category: "Moradia", amountCents: 280000, date: "2026-11-07T14:00:00Z" },
      { type: "expense" as const, description: "Supermercado Mensal", category: "Alimentação", amountCents: 124050, date: "2026-11-08T18:30:00Z" },
      { type: "expense" as const, description: "Restaurante Fim de Semana", category: "Lazer", amountCents: 34500, date: "2026-11-10T21:00:00Z" },
      { type: "expense" as const, description: "Combustível & Estacionamento", category: "Transporte", amountCents: 28000, date: "2026-11-11T12:00:00Z" },
      { type: "expense" as const, description: "Plano de Saúde & Farmácia", category: "Saúde", amountCents: 31000, date: "2026-11-13T10:15:00Z" },
      { type: "expense" as const, description: "Assinaturas e Software", category: "Serviços", amountCents: 18990, date: "2026-11-14T08:00:00Z" },

      // Mês Anterior (Outubro 2026)
      { type: "income" as const, description: "Salário Mensal — Consultoria", category: "Salário", amountCents: 850000, date: "2026-10-05T09:00:00Z" },
      { type: "income" as const, description: "Consultoria Avulsa", category: "Freelance", amountCents: 150000, date: "2026-10-18T15:00:00Z" },
      { type: "expense" as const, description: "Aluguel & Condomínio", category: "Moradia", amountCents: 280000, date: "2026-10-07T14:00:00Z" },
      { type: "expense" as const, description: "Supermercado Mensal", category: "Alimentação", amountCents: 119000, date: "2026-10-09T17:00:00Z" },
      { type: "expense" as const, description: "Viagem Curta de Feriado", category: "Lazer", amountCents: 89000, date: "2026-10-12T19:00:00Z" },

      // Mês de Referência (Setembro 2026)
      { type: "income" as const, description: "Salário Mensal — Consultoria", category: "Salário", amountCents: 850000, date: "2026-09-05T09:00:00Z" },
      { type: "expense" as const, description: "Aluguel & Condomínio", category: "Moradia", amountCents: 280000, date: "2026-09-07T14:00:00Z" },
      { type: "expense" as const, description: "Supermercado Mensal", category: "Alimentação", amountCents: 112000, date: "2026-09-10T15:00:00Z" },
      { type: "expense" as const, description: "Manutenção Carro", category: "Transporte", amountCents: 65000, date: "2026-09-22T10:00:00Z" },
    ];

    for (const t of seedTransactions) {
      await db.insert(transactions).values({
        userId: demoUser.id,
        type: t.type,
        description: t.description,
        category: t.category,
        amountCents: t.amountCents,
        transactionDate: new Date(t.date),
      });
    }

    console.log(`✅ ${seedTransactions.length} transações inseridas com sucesso.`);
  } else {
    console.log("ℹ️ Transações já cadastradas para o usuário de demonstração.");
  }

  console.log("\n🎉 Seed finalizado com sucesso!");
  console.log("-------------------------------------------------------");
  console.log("🔑 Credenciais para Login de Teste:");
  console.log("   E-mail: demo@editorial.com");
  console.log("   Senha:  senha123");
  console.log("-------------------------------------------------------\n");
  await closeDb();
  process.exit(0);
}

runSeed().catch(async (err) => {
  console.error("❌ Erro durante a execução do seed:", err);
  await closeDb();
  process.exit(1);
});
