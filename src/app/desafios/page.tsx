"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { getToken, decodeTokenPayload, clearToken } from "@/lib/device";
import { useApi } from "@/lib/swr";
import { Zap, Loader2, Clock, CheckCircle2, AlertTriangle } from "lucide-react";

interface DesafioMembro {
  desafio_id: string;
  nome: string;
  descricao: string;
  pontos: number;
  status: string;
  data_fim: string;
  resgatado_por: boolean;
}

interface DesafiosData {
  desafios: DesafioMembro[];
}

export default function DesafiosPage() {
  const router = useRouter();
  const [now, setNow] = useState(Date.now());

  useEffect(() => {
    const token = getToken();
    if (!token) { router.replace("/"); return; }
    const payload = decodeTokenPayload(token);
    if (!payload || typeof payload.exp !== "number" || payload.exp <= Date.now()) {
      clearToken(); router.replace("/"); return;
    }
    const interval = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(interval);
  }, [router]);

  const { data, isLoading } = useApi<DesafiosData>("/api/desafios");
  const desafios = data?.desafios || [];

  function getCountdown(dataFim: string) {
    if (!dataFim) return null;
    const end = new Date(dataFim).getTime();
    const diff = end - now;
    if (diff <= 0) return { label: "Encerrado", expired: true };
    const hours = Math.floor(diff / (1000 * 60 * 60));
    const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
    const seconds = Math.floor((diff % (1000 * 60)) / 1000);
    if (hours > 24) {
      const days = Math.floor(hours / 24);
      return { label: `${days}d ${hours % 24}h`, expired: false };
    }
    return {
      label: `${hours.toString().padStart(2, "0")}:${minutes.toString().padStart(2, "0")}:${seconds.toString().padStart(2, "0")}`,
      expired: false,
    };
  }

  if (isLoading && desafios.length === 0) {
    return (
      <div className="flex flex-1 items-center justify-center min-h-screen">
        <Loader2 size={32} className="animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="flex flex-col min-h-screen px-4 pt-6 pb-24">
      <div className="text-center mb-6">
        <div className="mb-3 flex items-center justify-center rounded-full bg-accent/10 p-4 mx-auto w-fit">
          <Zap size={28} className="text-accent" />
        </div>
        <h1 className="text-xl font-bold">Desafios Surpresa</h1>
        <p className="text-muted-foreground text-sm mt-1">Complete os desafios antes do tempo acabar!</p>
      </div>

      {desafios.length === 0 ? (
        <div className="flex flex-col items-center justify-center flex-1 text-center py-12">
          <Zap size={40} className="text-muted-foreground mb-3" />
          <p className="text-muted-foreground text-sm">Nenhum desafio ativo no momento.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {desafios.map((desafio) => {
            const countdown = getCountdown(desafio.data_fim);
            return (
              <div
                key={desafio.desafio_id}
                className={`rounded-xl border bg-card p-4 ${
                  desafio.resgatado_por ? "border-success/30" : countdown?.expired ? "border-destructive/30 opacity-60" : "border-border"
                }`}
              >
                <div className="flex items-start justify-between gap-3 mb-2">
                  <div className="flex-1 min-w-0">
                    <h3 className="text-sm font-semibold text-foreground">{desafio.nome}</h3>
                    <div className="flex items-center gap-2 mt-1">
                      <span className="text-xs font-bold text-accent">{desafio.pontos} pts</span>
                      {desafio.resgatado_por && (
                        <span className="flex items-center gap-0.5 text-[10px] text-success font-medium">
                          <CheckCircle2 size={10} />Resgatado
                        </span>
                      )}
                    </div>
                  </div>
                  {countdown && !desafio.resgatado_por && (
                    <div className={`flex items-center gap-1 px-2 py-1 rounded-lg text-xs font-mono font-bold ${
                      countdown.expired ? "bg-destructive/10 text-destructive" : "bg-warning/10 text-warning"
                    }`}>
                      {countdown.expired ? <AlertTriangle size={10} /> : <Clock size={10} />}
                      {countdown.label}
                    </div>
                  )}
                </div>
                {desafio.descricao && (
                  <div className="mt-2 rounded-lg bg-muted/50 p-3">
                    <p className="text-xs text-foreground whitespace-pre-wrap leading-relaxed">{desafio.descricao}</p>
                  </div>
                )}
                {desafio.data_fim && !countdown?.expired && !desafio.resgatado_por && (
                  <p className="text-[10px] text-muted-foreground mt-2">
                    Termina em: {new Date(desafio.data_fim).toLocaleString("pt-BR")}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
