import { FormEvent, useEffect, useState } from "react";
import { Link, useLocation } from "wouter";
import { toast } from "sonner";
import { ArrowLeft, CheckCircle2, ChevronRight, Eye, EyeOff, KeyRound, Mail } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { trpc } from "@/lib/trpc";

const logoUrl = "/manus-storage/controle-financeiro-logo_183b61ff.png";

export default function ResetPassword() {
  const [, setLocation] = useLocation();

  // Se houver ?token= na URL, entra diretamente no modo de redefinição
  const [tokenParam, setTokenParam] = useState<string>("");

  useEffect(() => {
    if (typeof window !== "undefined") {
      const urlParams = new URLSearchParams(window.location.search);
      const t = urlParams.get("token");
      if (t) {
        setTokenParam(t);
        setStep("reset");
        setToken(t);
      }
    }
  }, []);

  const [step, setStep] = useState<"request" | "reset">("request");
  const [email, setEmail] = useState("");
  const [token, setToken] = useState("");
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [devToken, setDevToken] = useState<string | null>(null);

  const requestMutation = trpc.auth.requestPasswordReset.useMutation();
  const resetMutation = trpc.auth.resetPassword.useMutation();

  const handleRequestSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const isEmailValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
    if (!isEmailValid) {
      setError("Digite um email válido.");
      return;
    }

    setError("");
    setSuccessMessage("");
    setDevToken(null);

    try {
      const response = await requestMutation.mutateAsync({ email });
      setSuccessMessage(response.message);
      toast.success("Solicitação processada.");

      if (response.resetToken) {
        setDevToken(response.resetToken);
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Erro ao solicitar recuperação.";
      setError(msg);
    }
  };

  const handleResetSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!token.trim()) {
      setError("Informe o token ou código de recuperação.");
      return;
    }
    if (password.length < 6) {
      setError("A nova senha precisa ter pelo menos 6 caracteres.");
      return;
    }
    if (password !== confirmation) {
      setError("As senhas digitadas não coincidem.");
      return;
    }

    setError("");

    try {
      const response = await resetMutation.mutateAsync({
        token: token.trim(),
        password,
      });

      setSuccessMessage(response.message);
      toast.success("Senha atualizada com sucesso!");
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Não foi possível redefinir a senha.";
      setError(msg);
    }
  };

  const fillTokenAndSwitch = (tok: string) => {
    setToken(tok);
    setStep("reset");
    setError("");
    setSuccessMessage("");
  };

  return (
    <div className="relative min-h-screen overflow-hidden bg-[#F4F7F5] text-[#173631]">
      {/* Coluna Visual Institucional */}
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
            <p className="fin-eyebrow text-[#9BE8D1]">Segurança e Continuidade</p>
            <h1 className="mt-4 font-display text-[3.6rem] leading-[0.98] tracking-[-0.055em] text-white xl:text-[4.4rem]">
              Recupere seu acesso com calma.
            </h1>
            <p className="mt-6 max-w-[310px] text-sm leading-relaxed text-white/65">
              Seus registros e metas continuam guardados em segurança. Siga os passos para definir uma nova chave.
            </p>
          </div>
          <p className="text-xs font-medium text-white/45">
            © 2026 Controle financeiro · Segurança editorial.
          </p>
        </div>
      </div>

      {/* Conteúdo Principal */}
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

          <div className="mb-6 flex items-center gap-2">
            <Link
              href="/login"
              className="inline-flex items-center text-xs font-bold text-[#456259] transition hover:text-[#0E504C]"
            >
              <ArrowLeft className="mr-1.5 h-3.5 w-3.5" />
              Voltar ao login
            </Link>
          </div>

          <div className="mb-8">
            <p className="fin-eyebrow">Recuperação de conta</p>
            <h2 className="mt-2 font-display text-[2.4rem] leading-none tracking-[-0.05em] text-[#173631]">
              {step === "request" ? "Esqueceu sua senha?" : "Criar nova senha"}
            </h2>
            <p className="mt-4 text-sm leading-relaxed text-[#6D7D77]">
              {step === "request"
                ? "Informe o seu e-mail cadastrado para enviarmos as instruções de redefinição."
                : "Defina sua nova credencial de acesso com no mínimo 6 caracteres."}
            </p>
          </div>

          {/* Estado de Sucesso Final */}
          {resetMutation.isSuccess && (
            <div className="rounded-xl border border-[#D0E2DB] bg-white p-6 shadow-sm">
              <div className="flex items-center gap-3 text-[#0E504C]">
                <CheckCircle2 className="h-6 w-6 text-[#179878]" />
                <h3 className="text-base font-bold text-[#173631]">Senha redefinida!</h3>
              </div>
              <p className="mt-3 text-xs leading-relaxed text-[#60736C]">
                Sua senha foi atualizada com sucesso. Agora você já pode acessar seu painel financeiro com a nova senha.
              </p>
              <Button
                onClick={() => setLocation("/login")}
                className="mt-5 h-11 w-full bg-[#0E504C] text-xs font-bold text-white hover:bg-[#0A403D]"
              >
                Ir para o login <ChevronRight className="ml-1.5 h-3.5 w-3.5" />
              </Button>
            </div>
          )}

          {/* Formulário Fase 1: Solicitar link */}
          {!resetMutation.isSuccess && step === "request" && (
            <form onSubmit={handleRequestSubmit} className="space-y-5">
              <div className="space-y-2">
                <label
                  htmlFor="reset-email"
                  className="text-xs font-extrabold text-[#456259]"
                >
                  Email cadastrado
                </label>
                <div className="relative">
                  <Input
                    id="reset-email"
                    type="email"
                    autoComplete="email"
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      setError("");
                    }}
                    placeholder="voce@email.com"
                    className="h-12 border-[#D5E3DE] bg-white px-4 text-sm focus-visible:ring-[#0E504C]"
                  />
                  <Mail className="absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8B9D97]" />
                </div>
              </div>

              {error && (
                <p
                  role="alert"
                  className="border-l-2 border-[#E98470] bg-[#FDF0EC] px-3 py-2.5 text-xs font-semibold text-[#B65343]"
                >
                  {error}
                </p>
              )}

              {successMessage && (
                <div className="rounded-md border border-[#C5DDD3] bg-[#EFF8F4] p-3 text-xs font-medium text-[#1A5C4A]">
                  <p>{successMessage}</p>
                </div>
              )}

              {/* Dica para ambiente de desenvolvimento/teste */}
              {devToken && (
                <div className="rounded-lg border border-[#D2E4DC] bg-white p-3.5 shadow-sm">
                  <p className="text-[0.68rem] font-bold uppercase tracking-wider text-[#0E504C]">
                    Token de desenvolvimento gerado:
                  </p>
                  <p className="mt-1 font-mono text-xs break-all text-[#284940]">{devToken}</p>
                  <button
                    type="button"
                    onClick={() => fillTokenAndSwitch(devToken)}
                    className="mt-2.5 inline-flex items-center text-xs font-extrabold text-[#0E504C] hover:underline"
                  >
                    Usar este token para redefinir agora <ChevronRight className="ml-1 h-3.5 w-3.5" />
                  </button>
                </div>
              )}

              <Button
                type="submit"
                disabled={requestMutation.isPending}
                className="h-12 w-full bg-[#0E504C] text-sm font-extrabold text-white shadow-[0_10px_24px_rgba(14,80,76,0.18)] hover:bg-[#0A403D]"
              >
                {requestMutation.isPending ? "Enviando..." : "Enviar instruções de recuperação"}
                {!requestMutation.isPending && <ChevronRight className="ml-2 h-4 w-4" />}
              </Button>

              <div className="pt-2 text-center">
                <button
                  type="button"
                  onClick={() => {
                    setStep("reset");
                    setError("");
                    setSuccessMessage("");
                  }}
                  className="text-xs font-bold text-[#456259] hover:text-[#0E504C] hover:underline"
                >
                  Já possui um token de recuperação? Clique aqui
                </button>
              </div>
            </form>
          )}

          {/* Formulário Fase 2: Redefinir senha com token */}
          {!resetMutation.isSuccess && step === "reset" && (
            <form onSubmit={handleResetSubmit} className="space-y-5">
              <div className="space-y-2">
                <label
                  htmlFor="reset-token"
                  className="text-xs font-extrabold text-[#456259]"
                >
                  Token de recuperação
                </label>
                <div className="relative">
                  <Input
                    id="reset-token"
                    type="text"
                    value={token}
                    onChange={(e) => {
                      setToken(e.target.value);
                      setError("");
                    }}
                    placeholder="Cole aqui o token recebido"
                    className="h-12 border-[#D5E3DE] bg-white px-4 font-mono text-xs focus-visible:ring-[#0E504C]"
                  />
                  <KeyRound className="absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8B9D97]" />
                </div>
              </div>

              <div className="space-y-2">
                <label
                  htmlFor="new-password"
                  className="text-xs font-extrabold text-[#456259]"
                >
                  Nova senha
                </label>
                <div className="relative">
                  <Input
                    id="new-password"
                    type={showPassword ? "text" : "password"}
                    autoComplete="new-password"
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      setError("");
                    }}
                    placeholder="Mínimo de 6 caracteres"
                    className="h-12 border-[#D5E3DE] bg-white px-4 pr-12 text-sm focus-visible:ring-[#0E504C]"
                  />
                  <button
                    type="button"
                    aria-label={showPassword ? "Ocultar senha" : "Mostrar senha"}
                    onClick={() => setShowPassword((curr) => !curr)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 rounded p-1.5 text-[#7D8E87] hover:bg-[#EDF4F1] hover:text-[#0E504C]"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <div className="space-y-2">
                <label
                  htmlFor="confirm-new-password"
                  className="text-xs font-extrabold text-[#456259]"
                >
                  Confirmar nova senha
                </label>
                <Input
                  id="confirm-new-password"
                  type="password"
                  autoComplete="new-password"
                  value={confirmation}
                  onChange={(e) => {
                    setConfirmation(e.target.value);
                    setError("");
                  }}
                  placeholder="Repita sua nova senha"
                  className="h-12 border-[#D5E3DE] bg-white px-4 text-sm focus-visible:ring-[#0E504C]"
                />
              </div>

              {error && (
                <p
                  role="alert"
                  className="border-l-2 border-[#E98470] bg-[#FDF0EC] px-3 py-2.5 text-xs font-semibold text-[#B65343]"
                >
                  {error}
                </p>
              )}

              <Button
                type="submit"
                disabled={resetMutation.isPending}
                className="h-12 w-full bg-[#0E504C] text-sm font-extrabold text-white shadow-[0_10px_24px_rgba(14,80,76,0.18)] hover:bg-[#0A403D]"
              >
                {resetMutation.isPending ? "Salvando..." : "Salvar nova senha"}
                {!resetMutation.isPending && <ChevronRight className="ml-2 h-4 w-4" />}
              </Button>

              <div className="pt-2 text-center">
                <button
                  type="button"
                  onClick={() => {
                    setStep("request");
                    setError("");
                  }}
                  className="text-xs font-bold text-[#456259] hover:text-[#0E504C] hover:underline"
                >
                  Voltar para solicitar novo token
                </button>
              </div>
            </form>
          )}

          <p className="mt-10 text-center text-[0.68rem] leading-relaxed text-[#9AA7A2]">
            Em caso de dúvidas, consulte o suporte da sua organização.
          </p>
        </div>
      </main>
    </div>
  );
}

