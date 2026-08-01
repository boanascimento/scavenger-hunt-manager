"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { getToken, decodeTokenPayload, clearToken } from "@/lib/device";
import { useApi } from "@/lib/swr";
import {
  Trophy, Users, Megaphone, Vote, QrCode, LogOut, Loader2, TrendingUp,
} from "lucide-react";
import Link from "next/link";

interface DashboardData {
  usuario: { nome: string; role: string; equipe_id: string };
  equipe: { nome_equipe: string; cor_hex: string };
  pontos_equipe: number;
  posicao: number;
  total_equipes: number;
  membros_equipe: number;
}

export default function DashboardPage() {
  const router = useRouter();
  const [userRole, setUserRole] = useState("");

  useEffect(() => {
    const token = getToken();
    if (!token) { router.replace("/"); return; }
    const payload = decodeTokenPayload(token);
    if (!payload || typeof payload.exp !== "number" || payload.exp <= Date.now()) {
      clearToken(); router.replace("/"); return;
    }
    setUserRole(payload.role as string);
  }, [router]);

  const { data: dashboard, isLoading } = useApi<DashboardData>("/api/dashboard");

  function handleLogout() {
    clearToken();
    router.replace("/");
  }

  if (isLoading && !dashboard) {
    return (
      <div className="flex flex-1 items-center justify-center min-h-screen">
        <Loader2 size={32} className="animate-spin text-primary" />
      </div>
    );
  }

  const equipeColor = dashboard?.equipe?.cor_hex || "#6366f1";
  const isLeader = userRole === "ROLE_LIDER" || userRole === "ROLE_VICE";
  const isAdmin = userRole === "ROLE_ADM";

  return (
    <div className="flex flex-col min-h-screen px-4 pt-6 pb-24">
      {/* Header */}
      <div className="mb-6">
        <div className="flex items-center justify-between mb-4">
          <div>
            <p className="text-sm text-muted-foreground">Olá,</p>
            <h1 className="text-xl font-bold text-foreground">
              {dashboard?.usuario?.nome || "Participante"}
            </h1>
          </div>
          <button onClick={handleLogout} className="flex items-center justify-center w-10 h-10 rounded-full bg-card border border-border" aria-label="Sair">
            <LogOut size={18} className="text-muted-foreground" />
          </button>
        </div>

        <div className="rounded-xl p-4 border" style={{ borderColor: equipeColor + "40", backgroundColor: equipeColor + "10" }}>
          <div className="flex items-center gap-3">
            <span className="w-4 h-4 rounded-full" style={{ backgroundColor: equipeColor }} />
            <span className="font-semibold text-foreground">{dashboard?.equipe?.nome_equipe || "Sua Equipe"}</span>
          </div>
          <div className="flex items-center gap-4 mt-3">
            <div className="flex items-center gap-1.5">
              <Trophy size={14} style={{ color: equipeColor }} />
              <span className="text-sm font-medium">{dashboard?.pontos_equipe ?? 0} pts</span>
            </div>
            <div className="flex items-center gap-1.5">
              <TrendingUp size={14} className="text-muted-foreground" />
              <span className="text-sm text-muted-foreground">{dashboard?.posicao ?? "-"}º de {dashboard?.total_equipes ?? "-"}</span>
            </div>
            <div className="flex items-center gap-1.5">
              <Users size={14} className="text-muted-foreground" />
              <span className="text-sm text-muted-foreground">{dashboard?.membros_equipe ?? 0} membros</span>
            </div>
          </div>
        </div>
      </div>

      {/* Quick actions */}
      <h2 className="text-sm font-medium text-muted-foreground uppercase tracking-wide mb-3">Ações</h2>
      <div className="grid grid-cols-2 gap-3 mb-6">
        <Link href="/votacao" className="flex flex-col items-center gap-2 rounded-xl border border-border bg-card p-5 transition-colors active:bg-muted">
          <Vote size={24} className="text-primary" />
          <span className="text-sm font-medium">Votação</span>
        </Link>
        {(isLeader || isAdmin) && (
          <Link href="/desafio/escanear" className="flex flex-col items-center gap-2 rounded-xl border border-border bg-card p-5 transition-colors active:bg-muted">
            <QrCode size={24} className="text-primary" />
            <span className="text-sm font-medium">Escanear QR</span>
          </Link>
        )}
        <Link href="/telao" className="flex flex-col items-center gap-2 rounded-xl border border-border bg-card p-5 transition-colors active:bg-muted">
          <Trophy size={24} className="text-warning" />
          <span className="text-sm font-medium">Ranking</span>
        </Link>
        {isAdmin && (
          <Link href="/admin/eventos" className="flex flex-col items-center gap-2 rounded-xl border border-border bg-card p-5 transition-colors active:bg-muted">
            <Megaphone size={24} className="text-accent" />
            <span className="text-sm font-medium">Admin</span>
          </Link>
        )}
      </div>

      {/* Mural */}
      {(isLeader || isAdmin) && (
        <div className="mt-2">
          <h2 className="text-sm font-medium text-muted-foreground uppercase tracking-wide mb-3">Mural de Avisos</h2>
          <div className="rounded-xl border border-border bg-card p-4">
            <p className="text-sm text-muted-foreground italic">Nenhum aviso no momento.</p>
          </div>
        </div>
      )}
    </div>
  );
}
