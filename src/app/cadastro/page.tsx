"use client";

import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { getDeviceUuid, setToken } from "@/lib/device";
import { UserPlus, Loader2, Check } from "lucide-react";

interface EquipeData {
  equipe_id: string;
  nome_equipe: string;
  cor_hex: string;
}

function CadastroContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const eventoSlug = searchParams.get("evento") || "";

  const [equipes, setEquipes] = useState<EquipeData[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  // Form state
  const [nome, setNome] = useState("");
  const [email, setEmail] = useState("");
  const [equipeId, setEquipeId] = useState("");

  useEffect(() => {
    async function fetchEquipes() {
      try {
        const res = await fetch(`/api/evento/${eventoSlug}`);
        const data = await res.json();

        if (data.success) {
          setEquipes(data.data.equipes);
        } else {
          setError("Evento não encontrado");
        }
      } catch {
        setError("Erro ao carregar equipes");
      } finally {
        setLoading(false);
      }
    }

    if (eventoSlug) {
      fetchEquipes();
    } else {
      setError("Link de evento inválido");
      setLoading(false);
    }
  }, [eventoSlug]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();

    if (!nome.trim() || !email.trim() || !equipeId) {
      setError("Preencha todos os campos");
      return;
    }

    setSubmitting(true);
    setError("");

    try {
      const deviceUuid = getDeviceUuid();

      const res = await fetch("/api/auth/cadastro", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          nome: nome.trim(),
          email: email.trim().toLowerCase(),
          equipe_id: equipeId,
          device_uuid: deviceUuid,
          evento_slug: eventoSlug,
        }),
      });

      const data = await res.json();

      if (data.success && data.data?.token) {
        setToken(data.data.token);
        router.replace("/dashboard");
      } else {
        setError(data.error || "Erro ao criar cadastro");
      }
    } catch {
      setError("Erro de conexão. Tente novamente.");
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) {
    return (
      <div className="flex flex-1 items-center justify-center min-h-screen">
        <Loader2 size={32} className="animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="flex flex-1 flex-col min-h-screen px-6 py-8">
      {/* Header */}
      <div className="text-center mb-8">
        <div className="mb-4 flex items-center justify-center rounded-full bg-primary/10 p-4 mx-auto w-fit">
          <UserPlus size={32} className="text-primary" />
        </div>
        <h1 className="text-2xl font-bold tracking-tight">Cadastro</h1>
        <p className="text-muted-foreground text-sm mt-1">
          Preencha seus dados para entrar na gincana
        </p>
      </div>

      {/* Form */}
      <form onSubmit={handleSubmit} className="w-full max-w-sm mx-auto space-y-5">
        {/* Nome */}
        <div className="space-y-2">
          <label htmlFor="nome" className="text-sm font-medium text-foreground">
            Nome completo
          </label>
          <input
            id="nome"
            type="text"
            value={nome}
            onChange={(e) => setNome(e.target.value)}
            placeholder="Seu nome"
            className="w-full rounded-xl border border-border bg-card px-4 py-3 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/50"
            required
          />
        </div>

        {/* Email */}
        <div className="space-y-2">
          <label htmlFor="email" className="text-sm font-medium text-foreground">
            E-mail
          </label>
          <input
            id="email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="seu@email.com"
            className="w-full rounded-xl border border-border bg-card px-4 py-3 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/50"
            required
          />
        </div>

        {/* Seleção de equipe */}
        <div className="space-y-2">
          <label className="text-sm font-medium text-foreground">
            Escolha sua equipe
          </label>
          <div className="grid grid-cols-2 gap-3">
            {equipes.map((equipe) => (
              <button
                key={equipe.equipe_id}
                type="button"
                onClick={() => setEquipeId(equipe.equipe_id)}
                className={`relative flex flex-col items-center gap-2 rounded-xl border-2 p-4 transition-all active:scale-95 ${
                  equipeId === equipe.equipe_id
                    ? "border-primary bg-primary/5"
                    : "border-border bg-card hover:border-muted-foreground/30"
                }`}
              >
                {equipeId === equipe.equipe_id && (
                  <div className="absolute top-2 right-2">
                    <Check size={14} className="text-primary" />
                  </div>
                )}
                <span
                  className="w-8 h-8 rounded-full border-2 border-border"
                  style={{ backgroundColor: equipe.cor_hex }}
                />
                <span className="text-xs font-medium text-foreground text-center leading-tight">
                  {equipe.nome_equipe}
                </span>
              </button>
            ))}
          </div>
        </div>

        {/* Error */}
        {error && (
          <p className="text-destructive text-sm text-center" role="alert">
            {error}
          </p>
        )}

        {/* Submit */}
        <button
          type="submit"
          disabled={submitting || !equipeId}
          className="w-full rounded-xl bg-primary px-6 py-4 text-base font-semibold text-primary-foreground transition-transform active:scale-95 disabled:opacity-50 disabled:active:scale-100"
        >
          {submitting ? (
            <Loader2 size={20} className="animate-spin mx-auto" />
          ) : (
            "Entrar na Gincana"
          )}
        </button>
      </form>
    </div>
  );
}

export default function CadastroPage() {
  return (
    <Suspense
      fallback={
        <div className="flex flex-1 items-center justify-center min-h-screen">
          <Loader2 size={32} className="animate-spin text-primary" />
        </div>
      }
    >
      <CadastroContent />
    </Suspense>
  );
}
