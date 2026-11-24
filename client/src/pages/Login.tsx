import { FormEvent, useEffect, useState } from "react";
import { Link, useLocation } from "wouter";
import { toast } from "sonner";
import { ChevronRight, Eye, EyeOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { trpc } from "@/lib/trpc";

const logoUrl = "/manus-storage/controle-financeiro-logo_183b61ff.png";

type LoginProps = {
  initialMode?: "login" | "register";
};

export default function Login({ initialMode = "login" }: LoginProps) {
  const [, setLocation] = useLocation();
  const [mode, setMode] = useState<"login" | "register">(initialMode);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");

  const utils = trpc.useUtils();
  const authQuery = trpc.auth.me.useQuery(undefined, { retry: false });

  useEffect(() => {
    setMode(initialMode);
    setError("");
  }, [initialMode]);

  const loginMutation = trpc.auth.login.useMutation();
  const registerMutation = trpc.auth.register.useMutation();
  const isSubmitting = loginMutation.isPending || registerMutation.isPending;

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const isEmailValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
    if (!isEmailValid) {
      setError("Digite um email válido para continuar.");
      return;
    }
    if (password.length < 6) {
      setError("A senha precisa ter pelo menos 6 caracteres.");
      return;
    }
    if (mode === "register" && name.trim().length < 2) {
      setError("Digite seu nome para criar o acesso.");
      return;
    }
    if (mode === "register" && password !== confirmation) {
      setError("As senhas precisam ser iguais.");
      return;
    }

    setError("");

    try {
      if (mode === "register") {
        await registerMutation.mutateAsync({
          email,
          password,
          name: name.trim() || email.split("@")[0],
        });
        toast.success("Conta criada! Seu painel está pronto.");
      } else {
        await loginMutation.mutateAsync({ email, password });
        toast.success("Login realizado com sucesso.");
      }

      await utils.auth.me.invalidate();
      await authQuery.refetch();
      setLocation("/dashboard");
    } catch (err: unknown) {
      let message = err instanceof Error ? err.message : "Não foi possível concluir o acesso.";
      if (
        message.toLowerCase().includes("failed query") ||
        message.toLowerCase().includes("econnrefused") ||
        message.toLowerCase().includes("database is not configured")
      ) {
        message = "O banco de dados ainda está inicializando ou não está acessível. Aguarde alguns instantes e tente novamente.";
      }
      setError(message);
    }
  };

  return (
    <div className="relative min-h-screen overflow-hidden bg-[#F4F7F5] text-[#173631]">
      {/* Coluna Visual Institucional — Swiss Finance */}
      <div className="absolute inset-y-0 left-0 hidden w-[42%] overflow-hidden bg-[#0E504C] lg:block">
        <div className="absolute -left-28 top-1/4 h-[520px] w-[520px] rounded-full border border-white/10" />
        <div className="absolute -left-10 top-[33%] h-[360px] w-[360px] rounded-full border border-white/[0.08]" />
        <div className="absolute inset-0 bg-gradient-to-br from-[#0E504C] via-[#0E504C] to-[#073732]" />
        <div className="relative flex h-full flex-col justify-between p-10 xl:p-14">
          <div className="flex items-center gap-3">
            <span className="flex h-11 w-11 items-center justify-center rounded-[0.9rem] border border-white/15 bg-white/10">
              <img
                src={logoUrl}
                alt="Símbolo Controle financeiro"
                className="h-9 w-9 rounded-[0.6rem] p-1"
              />
            </span>
            <span>
              <span className="block text-[0.62rem] font-extrabold uppercase tracking-[0.26em] text-[#64D6B4]">
                Controle
              </span>
              <span className="block text-[0.98rem] font-extrabold leading-none tracking-[-0.04em] text-white">
                financeiro
              </span>
            </span>
          </div>
          <div className="relative max-w-[370px]">
            <p className="fin-eyebrow text-[#9BE8D1]">Seu dinheiro, com contexto</p>
            <h1 className="mt-4 font-display text-[3.6rem] leading-[0.98] tracking-[-0.055em] text-white xl:text-[4.4rem]">
              Clareza para decidir melhor.
            </h1>
            <p className="mt-6 max-w-[310px] text-sm leading-relaxed text-white/65">
              Acompanhe o que entra, o que sai e o que importa para os seus próximos planos.
            </p>
          </div>
          <p className="text-xs font-medium text-white/45">
            © 2026 Controle financeiro · Feito para uma rotina mais tranquila.
          </p>
        </div>
      </div>

      {/* Coluna do Formulário */}
      <main className="relative flex min-h-screen items-center justify-center px-5 py-10 lg:ml-[42%] lg:px-10">
        <div className="w-full max-w-[430px]">
          {/* Header Mobile */}
          <div className="mb-10 flex items-center gap-3 lg:hidden">
            <span className="flex h-10 w-10 items-center justify-center rounded-[0.75rem] bg-[#0E504C]">
              <img
                src={logoUrl}
                alt="Símbolo Controle financeiro"
                className="h-8 w-8 rounded p-1"
              />
            </span>
            <span>
              <span className="block text-[0.58rem] font-extrabold uppercase tracking-[0.23em] text-[#0E504C]">
                Controle
              </span>
              <span className="block text-sm font-extrabold leading-none tracking-[-0.04em] text-[#173631]">
                financeiro
              </span>
            </span>
          </div>

          <div className="mb-8">
            <p className="fin-eyebrow">Área segura</p>
            <h2 className="mt-2 font-display text-[2.6rem] leading-none tracking-[-0.05em] text-[#173631]">
              {mode === "login" ? "Bom ter você de volta." : "Crie seu acesso."}
            </h2>
            <p className="mt-4 text-sm leading-relaxed text-[#6D7D77]">
              {mode === "login"
                ? "Entre para acompanhar o seu mês com mais clareza."
                : "Cadastre-se para salvar suas movimentações com segurança."}
            </p>
          </div>

          {authQuery.data && (
            <div className="mb-6 flex items-center justify-between rounded-xl border border-[#0E504C]/20 bg-[#E8F4F0] p-4 text-xs text-[#0E504C]">
              <span>
                Conectado como <strong>{authQuery.data.name || authQuery.data.email}</strong>
              </span>
              <Link
                href="/dashboard"
                className="font-bold underline hover:text-[#073732]"
              >
                Ir para o Dashboard &rarr;
              </Link>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">
            {mode === "register" && (
              <div className="space-y-2">
                <label
                  htmlFor="register-name"
                  className="text-xs font-extrabold text-[#456259]"
                >
                  Nome
                </label>
                <Input
                  id="register-name"
                  type="text"
                  autoComplete="name"
                  value={name}
                  onChange={(event) => {
                    setName(event.target.value);
                    setError("");
                  }}
                  placeholder="Como podemos chamar você?"
                  className="h-12 border-[#D5E3DE] bg-white px-4 text-sm focus-visible:ring-[#0E504C]"
                />
              </div>
            )}

            <div className="space-y-2">
              <label
                htmlFor="login-email"
                className="text-xs font-extrabold text-[#456259]"
              >
                Email
              </label>
              <Input
                id="login-email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(event) => {
                  setEmail(event.target.value);
                  setError("");
                }}
                placeholder="voce@email.com"
                className="h-12 border-[#D5E3DE] bg-white px-4 text-sm focus-visible:ring-[#0E504C]"
              />
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label
                  htmlFor="login-password"
                  className="text-xs font-extrabold text-[#456259]"
                >
                  Senha
                </label>
                {mode === "login" && (
                  <Link
                    href="/reset-password"
                    className="text-xs font-bold text-[#0E504C] hover:underline"
                  >
                    Esqueci minha senha
                  </Link>
                )}
              </div>
              <div className="relative">
                <Input
                  id="login-password"
                  type={showPassword ? "text" : "password"}
                  autoComplete={mode === "login" ? "current-password" : "new-password"}
                  value={password}
                  onChange={(event) => {
                    setPassword(event.target.value);
                    setError("");
                  }}
                  placeholder="Mínimo de 6 caracteres"
                  className="h-12 border-[#D5E3DE] bg-white px-4 pr-12 text-sm focus-visible:ring-[#0E504C]"
                />
                <button
                  type="button"
                  aria-label={showPassword ? "Ocultar senha" : "Mostrar senha"}
                  onClick={() => setShowPassword((current) => !current)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 rounded p-1.5 text-[#7D8E87] hover:bg-[#EDF4F1] hover:text-[#0E504C]"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            {mode === "register" && (
              <div className="space-y-2">
                <label
                  htmlFor="register-confirmation"
                  className="text-xs font-extrabold text-[#456259]"
                >
                  Confirmar senha
                </label>
                <Input
                  id="register-confirmation"
                  type="password"
                  autoComplete="new-password"
                  value={confirmation}
                  onChange={(event) => {
                    setConfirmation(event.target.value);
                    setError("");
                  }}
                  placeholder="Repita sua senha"
                  className="h-12 border-[#D5E3DE] bg-white px-4 text-sm focus-visible:ring-[#0E504C]"
                />
              </div>
            )}

            {error && (
              <div
                role="alert"
                className="space-y-1.5 rounded-md border-l-4 border-[#E98470] bg-[#FDF0EC] px-3.5 py-3 text-xs font-semibold text-[#B65343]"
              >
                <p>{error}</p>
                {error.toLowerCase().includes("banco") && (
                  <button
                    type="submit"
                    className="inline-block text-[0.72rem] font-bold text-[#0E504C] underline hover:text-[#073732]"
                  >
                    Tentar novamente agora
                  </button>
                )}
              </div>
            )}

            <Button
              type="submit"
              disabled={isSubmitting}
              className="h-12 w-full bg-[#0E504C] text-sm font-extrabold text-white shadow-[0_10px_24px_rgba(14,80,76,0.18)] hover:bg-[#0A403D]"
            >
              {isSubmitting
                ? "Aguarde..."
                : mode === "login"
                  ? "Entrar no meu painel"
                  : "Criar minha conta"}
              {!isSubmitting && <ChevronRight className="ml-2 h-4 w-4" />}
            </Button>
          </form>

          <p className="mt-8 text-center text-xs text-[#82918D]">
            {mode === "login" ? "Ainda não tem uma conta?" : "Já tem uma conta?"}{" "}
            {mode === "login" ? (
              <Link
                href="/register"
                onClick={() => {
                  setMode("register");
                  setError("");
                }}
                className="font-extrabold text-[#0E504C] hover:underline"
              >
                Criar acesso
              </Link>
            ) : (
              <Link
                href="/login"
                onClick={() => {
                  setMode("login");
                  setError("");
                }}
                className="font-extrabold text-[#0E504C] hover:underline"
              >
                Entrar
              </Link>
            )}
          </p>

          <p className="mt-10 text-center text-[0.68rem] leading-relaxed text-[#9AA7A2]">
            Ao entrar, você concorda com os termos de uso e a política de privacidade.
          </p>
        </div>
      </main>
    </div>
  );
}

