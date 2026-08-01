"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { getToken, decodeTokenPayload, clearToken } from "@/lib/device";
import { useApi } from "@/lib/swr";
import { Gamepad2, Loader2, Trophy } from "lucide-react";

interface JogosData {
  jogos: {
    jogo_id: string;
    nome_jogo: string;
    categoria: string;
    pts_1: number;
    pts_2: number;
    pts_3: number;
    status: string;
  }[];
}

export default function JogosPage() {
  const router = useRouter();

  useEffect(() => {
    const token = getToken();
    if (!token) { router.replace("/"); return; }
    const payload = decodeTokenPayload(token);
    if (!payload || typeof payload.exp !== "number" || payload.exp <= Date.now()) {
      clearToken(); router.replace("/"); return;
    }
  }, [router]);

  const { data, isLoading } = useApi<JogosData>("/api/jogos");
  const jogos = data?.jogos || [];

  function getStatusLabel(status: string) {
    switch (status) {
      case "em_andamento": return { label: "Em andamento", color: "bg-warning/10 text-warning" };
      case "finalizado": return { label: "Finalizado", color: "bg-success/10 text-success" };
      default: return { label: "Pendente", color: "bg-muted text-muted-foreground" };
    }
  }

  if (isLoading && jogos.length === 0) {
    return (
      <div className="flex flex-1 items-center justify-center min-h-screen">
        <Loader2 size={32} className="animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="flex flex-col min-h-screen px-4 pt-6 pb-24">
      <div className="text-center mb-6">
        <div className="mb-3 flex items-center justify-center rounded-full bg-primary/10 p-4 mx-auto w-fit">
          <Gamepad2 size={28} className="text-primary" />
        </div>
        <h1 className="text-xl font-bold">Jogos da Gincana</h1>
        <p className="text-muted-foreground text-sm mt-1">
          Confira os desafios e pontuações disponíveis
        </p>
      </div>

      {jogos.length === 0 ? (
        <div className="flex flex-col items-center justify-center flex-1 text-center py-12">
          <Gamepad2 size={40} className="text-muted-foreground mb-3" />
          <p className="text-muted-foreground text-sm">Nenhum jogo disponível no momento.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {jogos.map((jogo) => {
            const status = getStatusLabel(jogo.status);
            return (
              <div key={jogo.jogo_id} className="rounded-xl border border-border bg-card p-4">
                <div className="flex items-start justify-between gap-3 mb-3">
                  <div className="flex-1 min-w-0">
                    <h3 className="text-sm font-semibold text-foreground">{jogo.nome_jogo}</h3>
                    <p className="text-xs text-muted-foreground mt-0.5">{jogo.categoria}</p>
                  </div>
                  <span className={`text-[10px] font-medium px-2 py-0.5 rounded-full shrink-0 ${status.color}`}>
                    {status.label}
                  </span>
                </div>
                <div className="flex items-center gap-3">
                  <div className="flex items-center gap-1.5 flex-1">
                    <Trophy size={12} className="text-warning" />
                    <span className="text-xs text-muted-foreground">1º</span>
                    <span className="text-sm font-bold text-warning">{jogo.pts_1} pts</span>
                  </div>
                  <div className="flex items-center gap-1.5 flex-1">
                    <Trophy size={12} className="text-muted-foreground" />
                    <span className="text-xs text-muted-foreground">2º</span>
                    <span className="text-sm font-bold text-foreground">{jogo.pts_2} pts</span>
                  </div>
                  <div className="flex items-center gap-1.5 flex-1">
                    <Trophy size={12} className="text-muted-foreground" />
                    <span className="text-xs text-muted-foreground">3º</span>
                    <span className="text-sm font-bold text-foreground">{jogo.pts_3} pts</span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
