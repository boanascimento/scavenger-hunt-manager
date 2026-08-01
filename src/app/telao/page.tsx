"use client";

import { useApi } from "@/lib/swr";
import { Trophy, RefreshCw, Flame } from "lucide-react";

interface RankingItem {
  equipe_id: string;
  nome_equipe: string;
  cor_hex: string;
  pontos_total: number;
  posicao: number;
}

interface RankingData {
  ranking: RankingItem[];
}

export default function TelaoPage() {
  const { data, isLoading, isValidating, mutate } = useApi<RankingData>("/api/ranking", {
    refreshInterval: 30000, // Auto-refresh every 30s
  });

  const ranking = data?.ranking || [];
  const podium = ranking.slice(0, 3);
  const rest = ranking.slice(3);

  return (
    <div className="flex flex-col min-h-screen bg-background p-6 lg:p-12">
      {/* Header */}
      <div className="flex items-center justify-between mb-8 lg:mb-12">
        <div className="flex items-center gap-3">
          <Flame size={32} className="text-primary lg:w-10 lg:h-10" />
          <h1 className="text-2xl lg:text-4xl font-bold text-foreground">Ranking da Gincana</h1>
        </div>
        <button
          onClick={() => mutate()}
          className="flex items-center justify-center w-10 h-10 rounded-full bg-card border border-border"
          aria-label="Atualizar"
        >
          <RefreshCw size={16} className={`text-muted-foreground ${isValidating ? "animate-spin" : ""}`} />
        </button>
      </div>

      {isLoading && ranking.length === 0 ? (
        <div className="flex flex-1 items-center justify-center">
          <div className="animate-pulse text-primary"><Trophy size={64} /></div>
        </div>
      ) : ranking.length === 0 ? (
        <div className="flex flex-1 items-center justify-center">
          <p className="text-xl text-muted-foreground">Nenhuma pontuação registrada ainda.</p>
        </div>
      ) : (
        <>
          {/* Podium */}
          <div className="flex items-end justify-center gap-4 lg:gap-8 mb-10 lg:mb-16">
            {podium[1] && (
              <div className="flex flex-col items-center">
                <div className="w-16 h-16 lg:w-24 lg:h-24 rounded-full border-4 flex items-center justify-center mb-2" style={{ borderColor: podium[1].cor_hex, backgroundColor: podium[1].cor_hex + "20" }}>
                  <span className="text-xl lg:text-3xl font-bold">2º</span>
                </div>
                <p className="text-sm lg:text-lg font-bold text-center truncate max-w-[100px] lg:max-w-[160px]">{podium[1].nome_equipe}</p>
                <p className="text-lg lg:text-2xl font-bold mt-1" style={{ color: podium[1].cor_hex }}>{podium[1].pontos_total} pts</p>
                <div className="w-20 lg:w-32 h-24 lg:h-36 rounded-t-lg mt-2" style={{ backgroundColor: podium[1].cor_hex + "30" }} />
              </div>
            )}
            {podium[0] && (
              <div className="flex flex-col items-center">
                <Trophy size={28} className="text-warning mb-1 lg:w-10 lg:h-10" />
                <div className="w-20 h-20 lg:w-28 lg:h-28 rounded-full border-4 flex items-center justify-center mb-2" style={{ borderColor: podium[0].cor_hex, backgroundColor: podium[0].cor_hex + "20" }}>
                  <span className="text-2xl lg:text-4xl font-bold">1º</span>
                </div>
                <p className="text-base lg:text-xl font-bold text-center truncate max-w-[120px] lg:max-w-[180px]">{podium[0].nome_equipe}</p>
                <p className="text-xl lg:text-3xl font-bold mt-1" style={{ color: podium[0].cor_hex }}>{podium[0].pontos_total} pts</p>
                <div className="w-24 lg:w-36 h-32 lg:h-48 rounded-t-lg mt-2" style={{ backgroundColor: podium[0].cor_hex + "30" }} />
              </div>
            )}
            {podium[2] && (
              <div className="flex flex-col items-center">
                <div className="w-14 h-14 lg:w-20 lg:h-20 rounded-full border-4 flex items-center justify-center mb-2" style={{ borderColor: podium[2].cor_hex, backgroundColor: podium[2].cor_hex + "20" }}>
                  <span className="text-lg lg:text-2xl font-bold">3º</span>
                </div>
                <p className="text-sm lg:text-lg font-bold text-center truncate max-w-[100px] lg:max-w-[160px]">{podium[2].nome_equipe}</p>
                <p className="text-lg lg:text-2xl font-bold mt-1" style={{ color: podium[2].cor_hex }}>{podium[2].pontos_total} pts</p>
                <div className="w-16 lg:w-28 h-16 lg:h-24 rounded-t-lg mt-2" style={{ backgroundColor: podium[2].cor_hex + "30" }} />
              </div>
            )}
          </div>

          {/* Rest */}
          {rest.length > 0 && (
            <div className="w-full max-w-2xl mx-auto space-y-3">
              {rest.map((item) => (
                <div key={item.equipe_id} className="flex items-center gap-4 rounded-xl border border-border bg-card p-4 lg:p-5">
                  <span className="text-xl lg:text-2xl font-bold text-muted-foreground w-12 text-center">{item.posicao}º</span>
                  <span className="w-5 h-5 lg:w-6 lg:h-6 rounded-full shrink-0" style={{ backgroundColor: item.cor_hex }} />
                  <span className="flex-1 text-base lg:text-lg font-medium text-foreground">{item.nome_equipe}</span>
                  <span className="text-base lg:text-xl font-bold text-foreground">{item.pontos_total} pts</span>
                </div>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}
