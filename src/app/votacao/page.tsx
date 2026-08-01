"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { getToken, decodeTokenPayload, clearToken } from "@/lib/device";
import { Vote, Loader2, CheckCircle2, AlertCircle, User, Users, Crown, ChevronDown, ChevronUp } from "lucide-react";

interface Candidato {
  id_usuario: string;
  nome: string;
  email: string;
}

interface ResultadoEquipe {
  equipe_id: string;
  nome_equipe: string;
  cor_hex: string;
  votos: { email_candidato: string; nome: string; total: number }[];
  total_votos: number;
}

export default function VotacaoPage() {
  const router = useRouter();
  const [token, setTokenState] = useState<string | null>(null);
  const [userRole, setUserRole] = useState("");
  const [candidatos, setCandidatos] = useState<Candidato[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [selected, setSelected] = useState("");
  const [alreadyVoted, setAlreadyVoted] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState("");

  // ADM view
  const [resultados, setResultados] = useState<ResultadoEquipe[]>([]);
  const [definindo, setDefinindo] = useState<string | null>(null);
  const [definidoMsg, setDefinidoMsg] = useState<Record<string, string>>({});
  const [expandedEquipe, setExpandedEquipe] = useState<string | null>(null);

  useEffect(() => {
    const t = getToken();
    if (!t) {
      router.replace("/");
      return;
    }

    const payload = decodeTokenPayload(t);
    if (!payload || typeof payload.exp !== "number" || payload.exp <= Date.now()) {
      clearToken();
      router.replace("/");
      return;
    }

    setTokenState(t);
    setUserRole(payload.role as string);

    if (payload.role === "ROLE_ADM") {
      fetchResultados(t);
    } else {
      fetchVotacao(t);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [router]);

  async function fetchVotacao(t: string) {
    try {
      const res = await fetch("/api/votacao", {
        headers: { Authorization: `Bearer ${t}` },
      });
      const data = await res.json();

      if (data.success) {
        setCandidatos(data.data.candidatos || []);
        setAlreadyVoted(data.data.already_voted || false);
      } else {
        setError(data.error || "Erro ao carregar votação");
      }
    } catch {
      setError("Erro de conexão");
    } finally {
      setLoading(false);
    }
  }

  async function fetchResultados(t: string) {
    try {
      const res = await fetch("/api/admin/votacao/resultados", {
        headers: { Authorization: `Bearer ${t}` },
      });
      const data = await res.json();

      if (data.success) {
        setResultados(data.data.resultados || []);
      }
    } catch {
      // Silent fail
    } finally {
      setLoading(false);
    }
  }

  async function handleDefinirLideranca(equipe: ResultadoEquipe) {
    if (!token || equipe.votos.length === 0) return;

    setDefinindo(equipe.equipe_id);

    const lider_email = equipe.votos[0]?.email_candidato;
    const vice_email = equipe.votos[1]?.email_candidato || "";

    try {
      const res = await fetch("/api/admin/votacao/definir-lideranca", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          equipe_id: equipe.equipe_id,
          lider_email,
          vice_email,
        }),
      });

      const data = await res.json();
      if (data.success) {
        setDefinidoMsg((prev) => ({
          ...prev,
          [equipe.equipe_id]: `✓ ${equipe.votos[0]?.nome} = Líder${vice_email ? `, ${equipe.votos[1]?.nome} = Vice` : ""}`,
        }));
      } else {
        setDefinidoMsg((prev) => ({ ...prev, [equipe.equipe_id]: `Erro: ${data.error}` }));
      }
    } catch {
      setDefinidoMsg((prev) => ({ ...prev, [equipe.equipe_id]: "Erro de conexão" }));
    } finally {
      setDefinindo(null);
    }
  }

  async function handleVote() {
    if (!selected || !token) return;

    setSubmitting(true);
    setError("");

    try {
      const res = await fetch("/api/votacao", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          email_candidato: selected,
        }),
      });

      const data = await res.json();

      if (data.success) {
        setSuccess(true);
        if (navigator.vibrate) {
          navigator.vibrate(100);
        }
      } else {
        setError(data.error || "Erro ao registrar voto");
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

  // ===== ADM VIEW: Results =====
  if (userRole === "ROLE_ADM") {
    return (
      <div className="flex flex-col min-h-screen px-4 pt-6 pb-24">
        <div className="text-center mb-6">
          <div className="mb-3 flex items-center justify-center rounded-full bg-primary/10 p-4 mx-auto w-fit">
            <Vote size={28} className="text-primary" />
          </div>
          <h1 className="text-xl font-bold">Resultados da Votação</h1>
          <p className="text-muted-foreground text-sm mt-1">
            Visão geral dos votos por equipe
          </p>
        </div>

        {resultados.length === 0 ? (
          <div className="flex flex-col items-center justify-center flex-1 text-center">
            <AlertCircle size={32} className="text-muted-foreground mb-3" />
            <p className="text-muted-foreground text-sm">
              Nenhuma votação registrada ainda.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {resultados.map((equipe) => (
              <div
                key={equipe.equipe_id}
                className="rounded-xl border border-border bg-card overflow-hidden"
              >
                {/* Accordion header - clickable */}
                <button
                  onClick={() => setExpandedEquipe(expandedEquipe === equipe.equipe_id ? null : equipe.equipe_id)}
                  className="w-full flex items-center gap-3 p-3 text-left active:bg-muted/50 transition-colors"
                >
                  <span
                    className="w-4 h-4 rounded-full shrink-0"
                    style={{ backgroundColor: equipe.cor_hex }}
                  />
                  <span className="text-sm font-semibold flex-1 truncate">
                    {equipe.nome_equipe}
                  </span>
                  <span className="flex items-center gap-1 text-xs text-muted-foreground shrink-0">
                    <Users size={12} />
                    {equipe.total_votos} votos
                  </span>
                  {expandedEquipe === equipe.equipe_id ? (
                    <ChevronUp size={16} className="text-muted-foreground shrink-0" />
                  ) : (
                    <ChevronDown size={16} className="text-muted-foreground shrink-0" />
                  )}
                </button>

                {/* Accordion content */}
                {expandedEquipe === equipe.equipe_id && (
                <div className="p-3 border-t border-border space-y-2">
                  {equipe.votos.length === 0 ? (
                    <p className="text-xs text-muted-foreground italic">
                      Nenhum voto registrado
                    </p>
                  ) : (
                    <>
                      {equipe.votos.map((v, i) => (
                        <div
                          key={v.email_candidato}
                          className="flex items-center gap-2"
                        >
                          <span className={`text-xs font-bold w-5 ${i === 0 ? "text-warning" : i === 1 ? "text-muted-foreground" : "text-muted-foreground"}`}>
                            {i + 1}º
                          </span>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-1">
                              <p className="text-sm font-medium truncate">{v.nome}</p>
                              {i === 0 && <Crown size={12} className="text-warning shrink-0" />}
                            </div>
                            <p className="text-[10px] text-muted-foreground truncate">
                              {v.email_candidato}
                            </p>
                          </div>
                          <div className="flex items-center gap-1">
                            <div
                              className="h-2 rounded-full bg-primary"
                              style={{
                                width: `${
                                  equipe.total_votos > 0
                                    ? (v.total / equipe.total_votos) * 60
                                    : 0
                                }px`,
                              }}
                            />
                            <span className="text-xs font-bold text-foreground">
                              {v.total}
                            </span>
                          </div>
                        </div>
                      ))}

                      {/* Definir liderança button */}
                      {!definidoMsg[equipe.equipe_id] && equipe.votos.length >= 1 && (
                        <button
                          onClick={() => handleDefinirLideranca(equipe)}
                          disabled={definindo === equipe.equipe_id}
                          className="mt-3 flex items-center justify-center gap-2 w-full rounded-lg bg-primary/10 border border-primary/20 px-3 py-2.5 text-xs font-semibold text-primary transition-colors active:bg-primary/20 disabled:opacity-50"
                        >
                          {definindo === equipe.equipe_id ? (
                            <Loader2 size={14} className="animate-spin" />
                          ) : (
                            <Crown size={14} />
                          )}
                          Definir 1º como Líder{equipe.votos.length >= 2 ? " e 2º como Vice" : ""}
                        </button>
                      )}

                      {definidoMsg[equipe.equipe_id] && (
                        <p className={`mt-2 text-xs font-medium ${definidoMsg[equipe.equipe_id].startsWith("✓") ? "text-success" : "text-destructive"}`}>
                          {definidoMsg[equipe.equipe_id]}
                        </p>
                      )}
                    </>
                  )}
                </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    );
  }

  // ===== MEMBER VIEW: Vote =====

  // Already voted state
  if (alreadyVoted || success) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center min-h-screen px-6 text-center">
        <div className="mb-4 flex items-center justify-center rounded-full bg-success/10 p-5">
          <CheckCircle2 size={40} className="text-success" />
        </div>
        <h1 className="text-xl font-bold mb-2">Voto registrado!</h1>
        <p className="text-muted-foreground text-sm">
          {success
            ? "Seu voto foi computado com sucesso."
            : "Você já votou nesta eleição."}
        </p>
        <button
          onClick={() => router.push("/dashboard")}
          className="mt-6 rounded-xl bg-card border border-border px-6 py-3 text-sm font-medium transition-colors active:bg-muted"
        >
          Voltar ao Dashboard
        </button>
      </div>
    );
  }

  return (
    <div className="flex flex-col min-h-screen px-4 pt-6 pb-24">
      {/* Header */}
      <div className="text-center mb-6">
        <div className="mb-3 flex items-center justify-center rounded-full bg-primary/10 p-4 mx-auto w-fit">
          <Vote size={28} className="text-primary" />
        </div>
        <h1 className="text-xl font-bold">Eleição Interna</h1>
        <p className="text-muted-foreground text-sm mt-1">
          Vote em um candidato da sua equipe
        </p>
      </div>

      {/* Candidates list */}
      {candidatos.length === 0 ? (
        <div className="flex flex-col items-center justify-center flex-1 text-center">
          <AlertCircle size={32} className="text-muted-foreground mb-3" />
          <p className="text-muted-foreground text-sm">
            Nenhum candidato disponível para votação no momento.
          </p>
        </div>
      ) : (
        <div className="space-y-3 w-full max-w-sm mx-auto">
          {candidatos.map((candidato) => (
            <button
              key={candidato.id_usuario}
              type="button"
              onClick={() => setSelected(candidato.email)}
              className={`flex items-center gap-3 w-full rounded-xl border-2 p-4 text-left transition-all active:scale-[0.98] ${
                selected === candidato.email
                  ? "border-primary bg-primary/5"
                  : "border-border bg-card"
              }`}
            >
              <div
                className={`flex items-center justify-center w-10 h-10 rounded-full ${
                  selected === candidato.email
                    ? "bg-primary/20"
                    : "bg-muted"
                }`}
              >
                <User
                  size={18}
                  className={
                    selected === candidato.email
                      ? "text-primary"
                      : "text-muted-foreground"
                  }
                />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-foreground truncate">
                  {candidato.nome}
                </p>
                <p className="text-xs text-muted-foreground truncate">
                  {candidato.email}
                </p>
              </div>
              {selected === candidato.email && (
                <CheckCircle2 size={20} className="text-primary shrink-0" />
              )}
            </button>
          ))}
        </div>
      )}

      {/* Error */}
      {error && (
        <p className="text-destructive text-sm text-center mt-4" role="alert">
          {error}
        </p>
      )}

      {/* Vote button */}
      {candidatos.length > 0 && (
        <div className="mt-6 w-full max-w-sm mx-auto">
          <button
            onClick={handleVote}
            disabled={!selected || submitting}
            className="w-full rounded-xl bg-primary px-6 py-4 text-base font-semibold text-primary-foreground transition-transform active:scale-95 disabled:opacity-50 disabled:active:scale-100"
          >
            {submitting ? (
              <Loader2 size={20} className="animate-spin mx-auto" />
            ) : (
              "Confirmar Voto"
            )}
          </button>
          <p className="text-xs text-muted-foreground text-center mt-3">
            Seu voto é único e não pode ser alterado após confirmação.
          </p>
        </div>
      )}
    </div>
  );
}
