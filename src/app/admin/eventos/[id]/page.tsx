"use client";

import { useEffect, useState } from "react";
import { useRouter, useParams } from "next/navigation";
import { getToken, decodeTokenPayload, clearToken } from "@/lib/device";
import { useApi } from "@/lib/swr";
import {
  ArrowLeft,
  Loader2,
  Trophy,
  Users,
  Zap,
  ChevronDown,
  ChevronUp,
  User,
  Clock,
  Plus,
  Copy,
  Check,
} from "lucide-react";

interface Membro {
  id_usuario: string;
  nome: string;
  email: string;
  role: string;
  created_at: string;
}

interface PontuacaoItem {
  log_id: string;
  pontos: number;
  tipo: string;
  motivo: string;
  timestamp: string;
}

interface EquipeDetalhe {
  equipe_id: string;
  nome_equipe: string;
  cor_hex: string;
  lider_id: string;
  vice_id: string;
  membros: Membro[];
  pontos_total: number;
  pontuacoes: PontuacaoItem[];
}

interface EventoData {
  id_evento: string;
  nome_evento: string;
  slug: string;
  status: string;
  created_at: string;
}

interface Stats {
  total_equipes: number;
  total_participantes: number;
  total_pontos: number;
}

export default function EventoDetalhePage() {
  const router = useRouter();
  const params = useParams();
  const eventoId = params.id as string;

  const [token, setTokenState] = useState<string | null>(null);
  const [expandedTeam, setExpandedTeam] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<"equipes" | "pontuacoes" | "jogos" | "desafios">("equipes");
  const [copied, setCopied] = useState(false);

  // Score form
  const [showScoreForm, setShowScoreForm] = useState(false);
  const [scoreEquipeId, setScoreEquipeId] = useState("");
  const [scorePontos, setScorePontos] = useState("");
  const [scoreMotivo, setScoreMotivo] = useState("");
  const [scoreTipo, setScoreTipo] = useState("jogo");
  const [scoreSubmitting, setScoreSubmitting] = useState(false);
  const [scoreMsg, setScoreMsg] = useState({ type: "", text: "" });

  // Jogos state
  interface JogoItem {
    jogo_id: string;
    nome_jogo: string;
    categoria: string;
    pts_1: number;
    pts_2: number;
    pts_3: number;
    status: string;
  }
  const [showJogoForm, setShowJogoForm] = useState(false);
  const [jogoNome, setJogoNome] = useState("");
  const [jogoCategoria, setJogoCategoria] = useState("");
  const [jogoPts1, setJogoPts1] = useState("");
  const [jogoPts2, setJogoPts2] = useState("");
  const [jogoPts3, setJogoPts3] = useState("");
  const [jogoSubmitting, setJogoSubmitting] = useState(false);
  const [jogoMsg, setJogoMsg] = useState({ type: "", text: "" });

  // Desafios state
  interface DesafioItem {
    desafio_id: string;
    nome: string;
    descricao: string;
    hash: string;
    pontos: number;
    status: string;
    data_fim: string;
    resgatado_por: string;
    timestamp: string;
  }
  const [showDesafioForm, setShowDesafioForm] = useState(false);
  const [desafioNome, setDesafioNome] = useState("");
  const [desafioDescricao, setDesafioDescricao] = useState("");
  const [desafioPontos, setDesafioPontos] = useState("");
  const [desafioDataFim, setDesafioDataFim] = useState("");
  const [desafioSubmitting, setDesafioSubmitting] = useState(false);
  const [desafioMsg, setDesafioMsg] = useState({ type: "", text: "" });
  const [qrDataUrls, setQrDataUrls] = useState<Record<string, string>>({});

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
      return;
    }

    setTokenState(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [router, eventoId]);

  // Cached data fetching
  interface EventoResponse {
    evento: EventoData;
    equipes: EquipeDetalhe[];
    stats: Stats;
  }
  interface JogosResponse {
    jogos: JogoItem[];
  }
  interface DesafiosResponse {
    desafios: DesafioItem[];
  }

  const { data: eventoData, isLoading, mutate: mutateEvento } = useApi<EventoResponse>(
    token ? `/api/admin/eventos/${eventoId}` : null
  );
  const { data: jogosData, mutate: mutateJogos } = useApi<JogosResponse>(
    token ? "/api/admin/jogos" : null
  );
  const { data: desafiosData, mutate: mutateDesafios } = useApi<DesafiosResponse>(
    token ? "/api/admin/desafios" : null
  );

  const evento = eventoData?.evento || null;
  const equipes = eventoData?.equipes || [];
  const stats = eventoData?.stats || null;
  const jogos = jogosData?.jogos || [];
  const desafios = desafiosData?.desafios || [];

  // Generate QR codes when desafios change
  useEffect(() => {
    if (desafios.length > 0) {
      generateQRCodes(desafios);
    }
  }, [desafios]);

  async function handleJogoSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!token) return;

    setJogoSubmitting(true);
    setJogoMsg({ type: "", text: "" });

    try {
      const res = await fetch("/api/admin/jogos", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          nome_jogo: jogoNome.trim(),
          categoria: jogoCategoria.trim(),
          pts_1: Number(jogoPts1) || 0,
          pts_2: Number(jogoPts2) || 0,
          pts_3: Number(jogoPts3) || 0,
        }),
      });

      const data = await res.json();
      if (data.success) {
        setJogoMsg({ type: "success", text: "Jogo criado!" });
        setJogoNome("");
        setJogoCategoria("");
        setJogoPts1("");
        setJogoPts2("");
        setJogoPts3("");
        setShowJogoForm(false);
        await mutateJogos();
        setTimeout(() => setJogoMsg({ type: "", text: "" }), 3000);
      } else {
        setJogoMsg({ type: "error", text: data.error || "Erro ao criar jogo" });
      }
    } catch {
      setJogoMsg({ type: "error", text: "Erro de conexão" });
    } finally {
      setJogoSubmitting(false);
    }
  }


  async function generateQRCodes(desafiosList: DesafioItem[]) {
    const QRCode = (await import("qrcode")).default;
    const urls: Record<string, string> = {};
    for (const d of desafiosList) {
      try {
        urls[d.desafio_id] = await QRCode.toDataURL(d.hash, {
          width: 200,
          margin: 2,
          color: { dark: "#000000", light: "#ffffff" },
        });
      } catch {
        // Skip
      }
    }
    setQrDataUrls(urls);
  }

  async function handleDesafioSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!token) return;

    setDesafioSubmitting(true);
    setDesafioMsg({ type: "", text: "" });

    try {
      const res = await fetch("/api/admin/desafios", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          nome: desafioNome.trim(),
          descricao: desafioDescricao.trim(),
          pontos: Number(desafioPontos),
          data_fim: desafioDataFim || "",
        }),
      });

      const data = await res.json();
      if (data.success) {
        setDesafioMsg({ type: "success", text: "Desafio criado!" });
        setDesafioNome("");
        setDesafioDescricao("");
        setDesafioPontos("");
        setDesafioDataFim("");
        setShowDesafioForm(false);
        await mutateDesafios();
        setTimeout(() => setDesafioMsg({ type: "", text: "" }), 3000);
      } else {
        setDesafioMsg({ type: "error", text: data.error || "Erro ao criar" });
      }
    } catch {
      setDesafioMsg({ type: "error", text: "Erro de conexão" });
    } finally {
      setDesafioSubmitting(false);
    }
  }

  async function handleFinalizarDesafio(desafioId: string) {
    if (!token) return;

    try {
      const res = await fetch(`/api/admin/desafios/${desafioId}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ status: "finalizado" }),
      });

      const data = await res.json();
      if (data.success) {
        await mutateDesafios();
      }
    } catch {
      // Silent fail
    }
  }

  async function handleScoreSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!token) return;

    setScoreSubmitting(true);
    setScoreMsg({ type: "", text: "" });

    try {
      const res = await fetch("/api/admin/pontuacao", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          equipe_id: scoreEquipeId,
          pontos: Number(scorePontos),
          motivo: scoreMotivo.trim(),
          tipo: scoreTipo,
        }),
      });

      const data = await res.json();
      if (data.success) {
        setScoreMsg({ type: "success", text: "Pontuação lançada!" });
        setScoreEquipeId("");
        setScorePontos("");
        setScoreMotivo("");
        setShowScoreForm(false);
        await mutateEvento();
        setTimeout(() => setScoreMsg({ type: "", text: "" }), 3000);
      } else {
        setScoreMsg({ type: "error", text: data.error || "Erro ao lançar" });
      }
    } catch {
      setScoreMsg({ type: "error", text: "Erro de conexão" });
    } finally {
      setScoreSubmitting(false);
    }
  }

  async function copyLink() {
    if (!evento) return;
    const link = `${window.location.origin}/evento/${evento.slug}`;
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {}
  }

  function formatDate(dateStr: string) {
    if (!dateStr) return "";
    try {
      return new Date(dateStr).toLocaleDateString("pt-BR", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      });
    } catch {
      return dateStr;
    }
  }

  function formatTime(dateStr: string) {
    if (!dateStr) return "";
    try {
      return new Date(dateStr).toLocaleString("pt-BR", {
        day: "2-digit",
        month: "2-digit",
        hour: "2-digit",
        minute: "2-digit",
      });
    } catch {
      return dateStr;
    }
  }

  function getRoleBadge(role: string) {
    switch (role) {
      case "ROLE_LIDER":
        return "Líder";
      case "ROLE_VICE":
        return "Vice";
      case "ROLE_ADM":
        return "ADM";
      default:
        return "Membro";
    }
  }

  function getTipoBadgeColor(tipo: string) {
    switch (tipo) {
      case "jogo":
        return "bg-primary/10 text-primary";
      case "desafio":
        return "bg-accent/10 text-accent";
      case "bonus":
        return "bg-success/10 text-success";
      case "penalidade":
        return "bg-destructive/10 text-destructive";
      default:
        return "bg-muted text-muted-foreground";
    }
  }

  if (isLoading && !evento) {
    return (
      <div className="flex flex-1 items-center justify-center min-h-screen">
        <Loader2 size={32} className="animate-spin text-primary" />
      </div>
    );
  }

  if (!evento) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center min-h-screen px-6 text-center">
        <p className="text-muted-foreground">Evento não encontrado</p>
        <button
          onClick={() => router.push("/admin/eventos")}
          className="mt-4 text-primary text-sm font-medium"
        >
          Voltar
        </button>
      </div>
    );
  }

  return (
    <div className="flex flex-col min-h-screen px-4 pt-4 pb-24">
      {/* Back button + Event title */}
      <div className="flex items-center gap-3 mb-4">
        <button
          onClick={() => router.push("/admin/eventos")}
          className="flex items-center justify-center w-9 h-9 rounded-lg bg-card border border-border"
          aria-label="Voltar"
        >
          <ArrowLeft size={18} className="text-muted-foreground" />
        </button>
        <div className="flex-1 min-w-0">
          <h1 className="text-lg font-bold truncate">{evento.nome_evento}</h1>
          <div className="flex items-center gap-2">
            <span
              className={`text-[10px] font-medium px-2 py-0.5 rounded-full ${
                evento.status === "ativo"
                  ? "bg-success/10 text-success"
                  : "bg-muted text-muted-foreground"
              }`}
            >
              {evento.status}
            </span>
            <span className="text-xs text-muted-foreground">
              {formatDate(evento.created_at)}
            </span>
          </div>
        </div>
        <button
          onClick={copyLink}
          className="flex items-center gap-1 text-xs text-primary font-medium px-3 py-2 rounded-lg border border-border bg-card"
        >
          {copied ? <Check size={12} /> : <Copy size={12} />}
          {copied ? "Copiado" : "Link"}
        </button>
      </div>

      {/* Stats cards */}
      <div className="grid grid-cols-3 gap-3 mb-5">
        <div className="rounded-xl border border-border bg-card p-3 text-center">
          <Users size={16} className="text-primary mx-auto mb-1" />
          <p className="text-lg font-bold">{stats?.total_equipes ?? 0}</p>
          <p className="text-[10px] text-muted-foreground">Equipes</p>
        </div>
        <div className="rounded-xl border border-border bg-card p-3 text-center">
          <User size={16} className="text-accent mx-auto mb-1" />
          <p className="text-lg font-bold">{stats?.total_participantes ?? 0}</p>
          <p className="text-[10px] text-muted-foreground">Participantes</p>
        </div>
        <div className="rounded-xl border border-border bg-card p-3 text-center">
          <Zap size={16} className="text-warning mx-auto mb-1" />
          <p className="text-lg font-bold">{stats?.total_pontos ?? 0}</p>
          <p className="text-[10px] text-muted-foreground">Pontos</p>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 p-1 rounded-xl bg-muted mb-4">
        <button
          onClick={() => setActiveTab("equipes")}
          className={`flex-1 py-2 text-sm font-medium rounded-lg transition-colors ${
            activeTab === "equipes"
              ? "bg-card text-foreground shadow-sm"
              : "text-muted-foreground"
          }`}
        >
          Equipes
        </button>
        <button
          onClick={() => setActiveTab("pontuacoes")}
          className={`flex-1 py-2 text-sm font-medium rounded-lg transition-colors ${
            activeTab === "pontuacoes"
              ? "bg-card text-foreground shadow-sm"
              : "text-muted-foreground"
          }`}
        >
          Pontuações
        </button>
        <button
          onClick={() => setActiveTab("jogos")}
          className={`flex-1 py-2 text-sm font-medium rounded-lg transition-colors ${
            activeTab === "jogos"
              ? "bg-card text-foreground shadow-sm"
              : "text-muted-foreground"
          }`}
        >
          Jogos
        </button>
        <button
          onClick={() => setActiveTab("desafios")}
          className={`flex-1 py-2 text-sm font-medium rounded-lg transition-colors ${
            activeTab === "desafios"
              ? "bg-card text-foreground shadow-sm"
              : "text-muted-foreground"
          }`}
        >
          Desafios
        </button>
      </div>

      {/* Tab content: Equipes */}
      {activeTab === "equipes" && (
        <div className="space-y-3">
          {equipes.map((equipe, index) => (
            <div
              key={equipe.equipe_id}
              className="rounded-xl border border-border bg-card overflow-hidden"
            >
              {/* Team header - expandable */}
              <button
                onClick={() =>
                  setExpandedTeam(
                    expandedTeam === equipe.equipe_id ? null : equipe.equipe_id
                  )
                }
                className="w-full flex items-center gap-3 p-3 text-left active:bg-muted/50 transition-colors"
              >
                <span className="text-sm font-bold text-muted-foreground w-6 text-center">
                  {index + 1}º
                </span>
                <span
                  className="w-4 h-4 rounded-full shrink-0"
                  style={{ backgroundColor: equipe.cor_hex }}
                />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold truncate">
                    {equipe.nome_equipe}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {equipe.membros.length} membros
                  </p>
                </div>
                <span className="text-sm font-bold" style={{ color: equipe.cor_hex }}>
                  {equipe.pontos_total} pts
                </span>
                {expandedTeam === equipe.equipe_id ? (
                  <ChevronUp size={16} className="text-muted-foreground" />
                ) : (
                  <ChevronDown size={16} className="text-muted-foreground" />
                )}
              </button>

              {/* Expanded content */}
              {expandedTeam === equipe.equipe_id && (
                <div className="border-t border-border px-3 py-3 space-y-2">
                  <p className="text-[10px] font-medium text-muted-foreground uppercase tracking-wide">
                    Membros
                  </p>
                  {equipe.membros.length === 0 ? (
                    <p className="text-xs text-muted-foreground italic">
                      Nenhum membro cadastrado
                    </p>
                  ) : (
                    equipe.membros.map((membro) => (
                      <div
                        key={membro.id_usuario}
                        className="flex items-center gap-2 py-1.5"
                      >
                        <div className="w-7 h-7 rounded-full bg-muted flex items-center justify-center">
                          <User size={12} className="text-muted-foreground" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-xs font-medium truncate">
                            {membro.nome}
                          </p>
                          <p className="text-[10px] text-muted-foreground truncate">
                            {membro.email}
                          </p>
                        </div>
                        <span className="text-[10px] font-medium px-1.5 py-0.5 rounded bg-muted text-muted-foreground">
                          {getRoleBadge(membro.role)}
                        </span>
                      </div>
                    ))
                  )}
                </div>
              )}
            </div>
          ))}

          {equipes.length === 0 && (
            <p className="text-sm text-muted-foreground text-center py-8">
              Nenhuma equipe cadastrada neste evento.
            </p>
          )}
        </div>
      )}

      {/* Tab content: Pontuações */}
      {activeTab === "pontuacoes" && (
        <div>
          {/* Add score button */}
          <button
            onClick={() => setShowScoreForm(!showScoreForm)}
            className="flex items-center justify-center gap-2 w-full rounded-xl bg-primary px-4 py-3 text-sm font-semibold text-primary-foreground transition-transform active:scale-95 mb-4"
          >
            <Plus size={16} />
            Lançar Pontuação
          </button>

          {/* Score form */}
          {showScoreForm && (
            <form
              onSubmit={handleScoreSubmit}
              className="rounded-xl border border-border bg-card p-4 space-y-3 mb-4"
            >
              <select
                value={scoreEquipeId}
                onChange={(e) => setScoreEquipeId(e.target.value)}
                className="w-full rounded-lg border border-border bg-background px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary/50"
                required
              >
                <option value="">Selecione a equipe</option>
                {equipes.map((e) => (
                  <option key={e.equipe_id} value={e.equipe_id}>
                    {e.nome_equipe}
                  </option>
                ))}
              </select>

              <div className="flex gap-2">
                <select
                  value={scoreTipo}
                  onChange={(e) => setScoreTipo(e.target.value)}
                  className="flex-1 rounded-lg border border-border bg-background px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary/50"
                >
                  <option value="jogo">Jogo</option>
                  <option value="desafio">Desafio</option>
                  <option value="bonus">Bônus</option>
                  <option value="penalidade">Penalidade</option>
                </select>
                <input
                  type="number"
                  value={scorePontos}
                  onChange={(e) => setScorePontos(e.target.value)}
                  placeholder="Pts"
                  className="w-24 rounded-lg border border-border bg-background px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary/50"
                  required
                />
              </div>

              <input
                type="text"
                value={scoreMotivo}
                onChange={(e) => setScoreMotivo(e.target.value)}
                placeholder="Motivo (ex: Vitória no futebol)"
                className="w-full rounded-lg border border-border bg-background px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary/50"
                required
              />

              {scoreMsg.text && (
                <p
                  className={`text-xs ${
                    scoreMsg.type === "success" ? "text-success" : "text-destructive"
                  }`}
                >
                  {scoreMsg.text}
                </p>
              )}

              <button
                type="submit"
                disabled={scoreSubmitting}
                className="w-full rounded-lg bg-success px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-50 transition-transform active:scale-95"
              >
                {scoreSubmitting ? (
                  <Loader2 size={16} className="animate-spin mx-auto" />
                ) : (
                  "Confirmar"
                )}
              </button>
            </form>
          )}

          {/* Scores log grouped by team */}
          <div className="space-y-3">
            {equipes.map((equipe) =>
              equipe.pontuacoes.length > 0 ? (
                <div key={equipe.equipe_id}>
                  <div className="flex items-center gap-2 mb-2">
                    <span
                      className="w-3 h-3 rounded-full"
                      style={{ backgroundColor: equipe.cor_hex }}
                    />
                    <span className="text-xs font-medium text-muted-foreground">
                      {equipe.nome_equipe}
                    </span>
                  </div>
                  <div className="space-y-1.5">
                    {equipe.pontuacoes.map((p) => (
                      <div
                        key={p.log_id}
                        className="flex items-center gap-2 rounded-lg border border-border bg-card px-3 py-2"
                      >
                        <span
                          className={`text-[10px] font-medium px-1.5 py-0.5 rounded ${getTipoBadgeColor(
                            p.tipo
                          )}`}
                        >
                          {p.tipo}
                        </span>
                        <span className="flex-1 text-xs text-foreground truncate">
                          {p.motivo}
                        </span>
                        <span className="text-xs font-bold text-foreground">
                          {Number(p.pontos) > 0 ? "+" : ""}
                          {p.pontos}
                        </span>
                        <span className="flex items-center gap-0.5 text-[10px] text-muted-foreground">
                          <Clock size={10} />
                          {formatTime(p.timestamp)}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              ) : null
            )}

            {equipes.every((e) => e.pontuacoes.length === 0) && (
              <p className="text-sm text-muted-foreground text-center py-8">
                Nenhuma pontuação registrada ainda.
              </p>
            )}
          </div>
        </div>
      )}

      {/* Tab content: Jogos */}
      {activeTab === "jogos" && (
        <div>
          {/* Add game button */}
          <button
            onClick={() => setShowJogoForm(!showJogoForm)}
            className="flex items-center justify-center gap-2 w-full rounded-xl bg-primary px-4 py-3 text-sm font-semibold text-primary-foreground transition-transform active:scale-95 mb-4"
          >
            <Plus size={16} />
            Criar Jogo
          </button>

          {/* Game form */}
          {showJogoForm && (
            <form
              onSubmit={handleJogoSubmit}
              className="rounded-xl border border-border bg-card p-4 space-y-3 mb-4"
            >
              <input
                type="text"
                value={jogoNome}
                onChange={(e) => setJogoNome(e.target.value)}
                placeholder="Nome do jogo"
                className="w-full rounded-lg border border-border bg-background px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary/50"
                required
              />
              <input
                type="text"
                value={jogoCategoria}
                onChange={(e) => setJogoCategoria(e.target.value)}
                placeholder="Categoria (ex: esporte, quiz, criatividade)"
                className="w-full rounded-lg border border-border bg-background px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary/50"
                required
              />
              <div className="grid grid-cols-3 gap-2">
                <div className="space-y-1">
                  <label className="text-[10px] text-muted-foreground">1º lugar</label>
                  <input
                    type="number"
                    value={jogoPts1}
                    onChange={(e) => setJogoPts1(e.target.value)}
                    placeholder="Pts"
                    className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm text-center focus:outline-none focus:ring-2 focus:ring-primary/50"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] text-muted-foreground">2º lugar</label>
                  <input
                    type="number"
                    value={jogoPts2}
                    onChange={(e) => setJogoPts2(e.target.value)}
                    placeholder="Pts"
                    className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm text-center focus:outline-none focus:ring-2 focus:ring-primary/50"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] text-muted-foreground">3º lugar</label>
                  <input
                    type="number"
                    value={jogoPts3}
                    onChange={(e) => setJogoPts3(e.target.value)}
                    placeholder="Pts"
                    className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm text-center focus:outline-none focus:ring-2 focus:ring-primary/50"
                  />
                </div>
              </div>

              {jogoMsg.text && (
                <p className={`text-xs ${jogoMsg.type === "success" ? "text-success" : "text-destructive"}`}>
                  {jogoMsg.text}
                </p>
              )}

              <button
                type="submit"
                disabled={jogoSubmitting}
                className="w-full rounded-lg bg-success px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-50 transition-transform active:scale-95"
              >
                {jogoSubmitting ? (
                  <Loader2 size={16} className="animate-spin mx-auto" />
                ) : (
                  "Criar Jogo"
                )}
              </button>
            </form>
          )}

          {/* Games list */}
          <div className="space-y-2">
            {jogos.map((jogo) => (
              <div
                key={jogo.jogo_id}
                className="flex items-center gap-3 rounded-xl border border-border bg-card p-3"
              >
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-foreground truncate">
                    {jogo.nome_jogo}
                  </p>
                  <p className="text-xs text-muted-foreground">{jogo.categoria}</p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <div className="text-center">
                    <p className="text-[10px] text-muted-foreground">1º</p>
                    <p className="text-xs font-bold text-warning">{jogo.pts_1}</p>
                  </div>
                  <div className="text-center">
                    <p className="text-[10px] text-muted-foreground">2º</p>
                    <p className="text-xs font-bold text-muted-foreground">{jogo.pts_2}</p>
                  </div>
                  <div className="text-center">
                    <p className="text-[10px] text-muted-foreground">3º</p>
                    <p className="text-xs font-bold text-muted-foreground">{jogo.pts_3}</p>
                  </div>
                </div>
                <span
                  className={`text-[10px] font-medium px-2 py-0.5 rounded-full ${
                    jogo.status === "em_andamento"
                      ? "bg-warning/10 text-warning"
                      : jogo.status === "finalizado"
                      ? "bg-success/10 text-success"
                      : "bg-muted text-muted-foreground"
                  }`}
                >
                  {jogo.status === "em_andamento" ? "em andamento" : jogo.status}
                </span>
              </div>
            ))}

            {jogos.length === 0 && (
              <p className="text-sm text-muted-foreground text-center py-8">
                Nenhum jogo cadastrado ainda.
              </p>
            )}
          </div>
        </div>
      )}

      {/* Tab content: Desafios Surpresa */}
      {activeTab === "desafios" && (
        <div>
          {/* Create desafio button */}
          <button
            onClick={() => setShowDesafioForm(!showDesafioForm)}
            className="flex items-center justify-center gap-2 w-full rounded-xl bg-primary px-4 py-3 text-sm font-semibold text-primary-foreground transition-transform active:scale-95 mb-4"
          >
            <Plus size={16} />
            Criar Desafio Surpresa
          </button>

          {/* Desafio form */}
          {showDesafioForm && (
            <form
              onSubmit={handleDesafioSubmit}
              className="rounded-xl border border-border bg-card p-4 space-y-3 mb-4"
            >
              <input
                type="text"
                value={desafioNome}
                onChange={(e) => setDesafioNome(e.target.value)}
                placeholder="Nome do desafio"
                className="w-full rounded-lg border border-border bg-background px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary/50"
                required
              />
              <textarea
                value={desafioDescricao}
                onChange={(e) => setDesafioDescricao(e.target.value)}
                placeholder="Descrição — o que os participantes devem fazer"
                rows={3}
                className="w-full rounded-lg border border-border bg-background px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary/50 resize-none"
              />
              <input
                type="number"
                value={desafioPontos}
                onChange={(e) => setDesafioPontos(e.target.value)}
                placeholder="Pontos do desafio"
                className="w-full rounded-lg border border-border bg-background px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary/50"
                required
              />
              <div className="space-y-1">
                <label className="text-xs text-muted-foreground">Data/hora de término (opcional)</label>
                <input
                  type="datetime-local"
                  value={desafioDataFim}
                  onChange={(e) => setDesafioDataFim(e.target.value)}
                  className="w-full rounded-lg border border-border bg-background px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary/50"
                />
              </div>

              {desafioMsg.text && (
                <p className={`text-xs ${desafioMsg.type === "success" ? "text-success" : "text-destructive"}`}>
                  {desafioMsg.text}
                </p>
              )}

              <button
                type="submit"
                disabled={desafioSubmitting}
                className="w-full rounded-lg bg-success px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-50 transition-transform active:scale-95"
              >
                {desafioSubmitting ? (
                  <Loader2 size={16} className="animate-spin mx-auto" />
                ) : (
                  "Criar Desafio"
                )}
              </button>
            </form>
          )}

          {/* Desafios list with QR codes */}
          <div className="space-y-3">
            {desafios.map((desafio) => (
              <div
                key={desafio.desafio_id}
                className={`rounded-xl border bg-card p-4 ${
                  desafio.status === "finalizado" ? "border-border/50 opacity-70" : "border-border"
                }`}
              >
                <div className="flex items-start justify-between gap-3 mb-2">
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-foreground">
                      {desafio.nome}
                    </p>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      {desafio.pontos} pontos
                    </p>
                  </div>
                  <span
                    className={`text-[10px] font-medium px-2 py-0.5 rounded-full shrink-0 ${
                      desafio.status === "finalizado"
                        ? "bg-muted text-muted-foreground"
                        : desafio.resgatado_por
                        ? "bg-success/10 text-success"
                        : "bg-warning/10 text-warning"
                    }`}
                  >
                    {desafio.status === "finalizado"
                      ? "Finalizado"
                      : desafio.resgatado_por
                      ? "Resgatado"
                      : "Ativo"}
                  </span>
                </div>

                {/* Description */}
                {desafio.descricao && (
                  <p className="text-xs text-muted-foreground mb-2 whitespace-pre-wrap">
                    {desafio.descricao}
                  </p>
                )}

                {/* Data fim */}
                {desafio.data_fim && (
                  <p className="text-[10px] text-muted-foreground mb-2">
                    Termina em: {new Date(desafio.data_fim).toLocaleString("pt-BR")}
                  </p>
                )}

                {/* QR Code display */}
                {desafio.status !== "finalizado" && (
                  <div className="flex flex-col items-center gap-2 py-2">
                    {qrDataUrls[desafio.desafio_id] ? (
                      <img
                        src={qrDataUrls[desafio.desafio_id]}
                        alt={`QR Code: ${desafio.nome}`}
                        className="w-40 h-40 rounded-lg bg-white p-2"
                      />
                    ) : (
                      <div className="w-40 h-40 rounded-lg bg-muted animate-pulse" />
                    )}
                    <p className="text-[10px] font-mono text-muted-foreground">
                      Hash: {desafio.hash}
                    </p>
                  </div>
                )}

                {desafio.resgatado_por && (
                  <p className="text-xs text-muted-foreground text-center mt-1">
                    Resgatado por: {desafio.resgatado_por}
                  </p>
                )}

                {/* Finalizar button */}
                {desafio.status !== "finalizado" && (
                  <button
                    onClick={() => handleFinalizarDesafio(desafio.desafio_id)}
                    className="mt-3 w-full rounded-lg border border-destructive/30 bg-destructive/5 px-3 py-2 text-xs font-medium text-destructive transition-colors active:bg-destructive/10"
                  >
                    Finalizar Desafio
                  </button>
                )}
              </div>
            ))}

            {desafios.length === 0 && (
              <p className="text-sm text-muted-foreground text-center py-8">
                Nenhum desafio surpresa criado ainda.
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
