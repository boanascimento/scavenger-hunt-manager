"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { getToken, decodeTokenPayload, setToken, clearToken } from "@/lib/device";
import {
  Flame,
  Users,
  Link2,
  Plus,
  Trash2,
  Loader2,
  ChevronRight,
  ChevronLeft,
  Check,
  Copy,
} from "lucide-react";

interface EquipeInput {
  nome_equipe: string;
  cor_hex: string;
}

const DEFAULT_COLORS = [
  "#ef4444",
  "#3b82f6",
  "#22c55e",
  "#f59e0b",
  "#8b5cf6",
  "#ec4899",
  "#14b8a6",
  "#f97316",
];

export default function SetupPage() {
  const router = useRouter();
  const [step, setStep] = useState(1);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  // Auth guard: require ADM login
  useEffect(() => {
    const t = getToken();
    if (!t) {
      router.replace("/admin/login");
      return;
    }
    const payload = decodeTokenPayload(t);
    if (!payload || typeof payload.exp !== "number" || payload.exp <= Date.now()) {
      clearToken();
      router.replace("/admin/login");
      return;
    }
    if (payload.role !== "ROLE_ADM") {
      router.replace("/dashboard");
    }
  }, [router]);

  // Step 1: Event data
  const [nomeEvento, setNomeEvento] = useState("");
  const [slug, setSlug] = useState("");
  const [pin, setPin] = useState("");

  // Step 2: Teams
  const [equipes, setEquipes] = useState<EquipeInput[]>([
    { nome_equipe: "", cor_hex: DEFAULT_COLORS[0] },
    { nome_equipe: "", cor_hex: DEFAULT_COLORS[1] },
  ]);

  // Step 3: Generated link
  const [generatedLink, setGeneratedLink] = useState("");
  const [copied, setCopied] = useState(false);

  function generateSlug(name: string) {
    return name
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");
  }

  function handleNomeChange(value: string) {
    setNomeEvento(value);
    setSlug(generateSlug(value));
  }

  function addEquipe() {
    const nextColor = DEFAULT_COLORS[equipes.length % DEFAULT_COLORS.length];
    setEquipes([...equipes, { nome_equipe: "", cor_hex: nextColor }]);
  }

  function removeEquipe(index: number) {
    if (equipes.length <= 2) return;
    setEquipes(equipes.filter((_, i) => i !== index));
  }

  function updateEquipe(index: number, field: keyof EquipeInput, value: string) {
    const updated = [...equipes];
    updated[index] = { ...updated[index], [field]: value };
    setEquipes(updated);
  }

  function canProceedStep1() {
    return nomeEvento.trim() && slug.trim() && pin.trim().length >= 4;
  }

  function canProceedStep2() {
    return equipes.every((e) => e.nome_equipe.trim() && e.cor_hex.trim());
  }

  async function handleFinish() {
    setSubmitting(true);
    setError("");

    try {
      const res = await fetch("/api/admin/setup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          nome_evento: nomeEvento.trim(),
          slug: slug.trim(),
          pin_adm: pin.trim(),
          equipes: equipes.map((e) => ({
            nome_equipe: e.nome_equipe.trim(),
            cor_hex: e.cor_hex,
          })),
        }),
      });

      const data = await res.json();

      if (data.success) {
        // Store admin token
        if (data.data?.token) {
          setToken(data.data.token);
        }
        const link = `${window.location.origin}/evento/${slug}`;
        setGeneratedLink(link);
        setStep(3);
      } else {
        setError(data.error || "Erro ao criar evento");
      }
    } catch {
      setError("Erro de conexão. Tente novamente.");
    } finally {
      setSubmitting(false);
    }
  }

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(generatedLink);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback for clipboard
    }
  }

  return (
    <div className="flex flex-col min-h-screen px-4 pt-6 pb-24">
      {/* Progress indicator */}
      <div className="flex items-center justify-center gap-2 mb-8">
        {[1, 2, 3].map((s) => (
          <div
            key={s}
            className={`h-2 rounded-full transition-all ${
              s === step
                ? "w-8 bg-primary"
                : s < step
                ? "w-8 bg-success"
                : "w-8 bg-border"
            }`}
          />
        ))}
      </div>

      {/* Step 1: Event Data */}
      {step === 1 && (
        <div className="w-full max-w-sm mx-auto">
          <div className="text-center mb-6">
            <div className="mb-3 flex items-center justify-center rounded-full bg-primary/10 p-4 mx-auto w-fit">
              <Flame size={28} className="text-primary" />
            </div>
            <h1 className="text-xl font-bold">Dados do Evento</h1>
            <p className="text-muted-foreground text-sm mt-1">
              Passo 1 de 3 — Defina o nome e PIN de acesso
            </p>
          </div>

          <div className="space-y-4">
            <div className="space-y-2">
              <label htmlFor="nome-evento" className="text-sm font-medium">
                Nome do Evento
              </label>
              <input
                id="nome-evento"
                type="text"
                value={nomeEvento}
                onChange={(e) => handleNomeChange(e.target.value)}
                placeholder="Ex: Acampamento 2025"
                className="w-full rounded-xl border border-border bg-card px-4 py-3 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/50"
              />
            </div>

            <div className="space-y-2">
              <label htmlFor="slug" className="text-sm font-medium">
                Slug da URL
              </label>
              <div className="flex items-center gap-2">
                <span className="text-xs text-muted-foreground">/evento/</span>
                <input
                  id="slug"
                  type="text"
                  value={slug}
                  onChange={(e) => setSlug(e.target.value)}
                  placeholder="acampamento-2025"
                  className="flex-1 rounded-xl border border-border bg-card px-4 py-3 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/50"
                />
              </div>
            </div>

            <div className="space-y-2">
              <label htmlFor="pin" className="text-sm font-medium">
                PIN Mestre (min. 4 dígitos)
              </label>
              <input
                id="pin"
                type="password"
                inputMode="numeric"
                value={pin}
                onChange={(e) => setPin(e.target.value)}
                placeholder="••••"
                maxLength={8}
                className="w-full rounded-xl border border-border bg-card px-4 py-3 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/50"
              />
              <p className="text-xs text-muted-foreground">
                Será usado para acessar o painel administrativo
              </p>
            </div>
          </div>

          <button
            onClick={() => setStep(2)}
            disabled={!canProceedStep1()}
            className="mt-6 flex items-center justify-center gap-2 w-full rounded-xl bg-primary px-6 py-4 text-base font-semibold text-primary-foreground disabled:opacity-50 transition-transform active:scale-95"
          >
            Próximo
            <ChevronRight size={18} />
          </button>
        </div>
      )}

      {/* Step 2: Teams */}
      {step === 2 && (
        <div className="w-full max-w-sm mx-auto">
          <div className="text-center mb-6">
            <div className="mb-3 flex items-center justify-center rounded-full bg-primary/10 p-4 mx-auto w-fit">
              <Users size={28} className="text-primary" />
            </div>
            <h1 className="text-xl font-bold">Gerenciador de Equipes</h1>
            <p className="text-muted-foreground text-sm mt-1">
              Passo 2 de 3 — Adicione equipes e suas cores
            </p>
          </div>

          <div className="space-y-3 mb-4">
            {equipes.map((equipe, index) => (
              <div
                key={index}
                className="flex items-center gap-2 rounded-xl border border-border bg-card p-3"
              >
                <input
                  type="color"
                  value={equipe.cor_hex}
                  onChange={(e) => updateEquipe(index, "cor_hex", e.target.value)}
                  className="w-10 h-10 rounded-lg border border-border cursor-pointer bg-transparent p-0.5"
                  aria-label={`Cor da equipe ${index + 1}`}
                />
                <input
                  type="text"
                  value={equipe.nome_equipe}
                  onChange={(e) => updateEquipe(index, "nome_equipe", e.target.value)}
                  placeholder={`Equipe ${index + 1}`}
                  className="flex-1 rounded-lg border-0 bg-transparent px-2 py-1 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none"
                />
                {equipes.length > 2 && (
                  <button
                    onClick={() => removeEquipe(index)}
                    className="flex items-center justify-center w-8 h-8 rounded-lg text-destructive hover:bg-destructive/10"
                    aria-label="Remover equipe"
                  >
                    <Trash2 size={16} />
                  </button>
                )}
              </div>
            ))}
          </div>

          <button
            onClick={addEquipe}
            className="flex items-center justify-center gap-2 w-full rounded-xl border border-dashed border-border bg-card/50 px-4 py-3 text-sm text-muted-foreground transition-colors hover:border-primary hover:text-primary"
          >
            <Plus size={16} />
            Adicionar Equipe
          </button>

          {error && (
            <p className="text-destructive text-sm text-center mt-4" role="alert">
              {error}
            </p>
          )}

          <div className="flex gap-3 mt-6">
            <button
              onClick={() => setStep(1)}
              className="flex items-center justify-center gap-1 flex-1 rounded-xl border border-border bg-card px-4 py-4 text-sm font-medium transition-colors active:bg-muted"
            >
              <ChevronLeft size={16} />
              Voltar
            </button>
            <button
              onClick={handleFinish}
              disabled={!canProceedStep2() || submitting}
              className="flex items-center justify-center gap-2 flex-[2] rounded-xl bg-primary px-6 py-4 text-base font-semibold text-primary-foreground disabled:opacity-50 transition-transform active:scale-95"
            >
              {submitting ? (
                <Loader2 size={20} className="animate-spin" />
              ) : (
                <>
                  Criar Evento
                  <Check size={18} />
                </>
              )}
            </button>
          </div>
        </div>
      )}

      {/* Step 3: Generated Link */}
      {step === 3 && (
        <div className="w-full max-w-sm mx-auto text-center">
          <div className="mb-6">
            <div className="mb-3 flex items-center justify-center rounded-full bg-success/10 p-4 mx-auto w-fit">
              <Link2 size={28} className="text-success" />
            </div>
            <h1 className="text-xl font-bold">Evento Criado!</h1>
            <p className="text-muted-foreground text-sm mt-1">
              Passo 3 de 3 — Compartilhe o link com os participantes
            </p>
          </div>

          <div className="rounded-xl border border-border bg-card p-4 mb-4">
            <p className="text-xs text-muted-foreground mb-2">Link de convite:</p>
            <p className="text-sm font-mono text-foreground break-all">
              {generatedLink}
            </p>
          </div>

          <button
            onClick={copyLink}
            className="flex items-center justify-center gap-2 w-full rounded-xl bg-primary px-6 py-4 text-base font-semibold text-primary-foreground transition-transform active:scale-95 mb-4"
          >
            {copied ? (
              <>
                <Check size={18} />
                Copiado!
              </>
            ) : (
              <>
                <Copy size={18} />
                Copiar Link
              </>
            )}
          </button>

          <button
            onClick={() => router.push("/admin/eventos")}
            className="w-full rounded-xl border border-border bg-card px-6 py-4 text-sm font-medium transition-colors active:bg-muted"
          >
            Ver Meus Eventos
          </button>
        </div>
      )}
    </div>
  );
}
