"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { getToken, decodeTokenPayload, clearToken } from "@/lib/device";
import { useApi } from "@/lib/swr";
import {
  Flame, Plus, Loader2, Users, Calendar, ChevronRight, LogOut, Copy, Check,
} from "lucide-react";

interface EventoItem {
  id_evento: string;
  nome_evento: string;
  slug: string;
  status: string;
  created_at: string;
  total_equipes: number;
  total_participantes: number;
}

interface EventosData {
  eventos: EventoItem[];
}

export default function EventosListPage() {
  const router = useRouter();
  const [copiedSlug, setCopiedSlug] = useState<string | null>(null);

  useEffect(() => {
    const t = getToken();
    if (!t) { router.replace("/admin/login"); return; }
    const payload = decodeTokenPayload(t);
    if (!payload || typeof payload.exp !== "number" || payload.exp <= Date.now()) {
      clearToken(); router.replace("/admin/login"); return;
    }
    if (payload.role !== "ROLE_ADM") { router.replace("/dashboard"); return; }
  }, [router]);

  const { data, isLoading } = useApi<EventosData>("/api/admin/eventos");
  const eventos = data?.eventos || [];

  function handleLogout() { clearToken(); router.replace("/"); }

  async function copyLink(slug: string) {
    const link = `${window.location.origin}/evento/${slug}`;
    try {
      await navigator.clipboard.writeText(link);
      setCopiedSlug(slug);
      setTimeout(() => setCopiedSlug(null), 2000);
    } catch {}
  }

  function formatDate(dateStr: string) {
    if (!dateStr) return "";
    try {
      return new Date(dateStr).toLocaleDateString("pt-BR", { day: "2-digit", month: "short", year: "numeric" });
    } catch { return dateStr; }
  }

  if (isLoading && eventos.length === 0) {
    return (
      <div className="flex flex-1 items-center justify-center min-h-screen">
        <Loader2 size={32} className="animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="flex flex-col min-h-screen px-4 pt-6 pb-24">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-xl font-bold">Meus Eventos</h1>
          <p className="text-sm text-muted-foreground">Gerencie suas gincanas</p>
        </div>
        <button onClick={handleLogout} className="flex items-center justify-center w-10 h-10 rounded-full bg-card border border-border" aria-label="Sair">
          <LogOut size={18} className="text-muted-foreground" />
        </button>
      </div>

      {eventos.length === 0 ? (
        <div className="flex flex-1 flex-col items-center justify-center text-center py-16">
          <div className="mb-4 flex items-center justify-center rounded-full bg-muted p-5">
            <Flame size={32} className="text-muted-foreground" />
          </div>
          <h2 className="text-lg font-semibold mb-1">Nenhum evento criado</h2>
          <p className="text-sm text-muted-foreground mb-6 max-w-xs">
            Crie seu primeiro evento de gincana para começar.
          </p>
        </div>
      ) : (
        <div className="space-y-3 mb-6">
          {eventos.map((evento) => (
            <div key={evento.id_evento} className="rounded-xl border border-border bg-card overflow-hidden">
              <button onClick={() => router.push(`/admin/eventos/${evento.id_evento}`)} className="w-full p-4 text-left flex items-center gap-3 active:bg-muted/50 transition-colors">
                <div className="flex items-center justify-center w-10 h-10 rounded-lg bg-primary/10 shrink-0">
                  <Flame size={20} className="text-primary" />
                </div>
                <div className="flex-1 min-w-0">
                  <h3 className="text-sm font-semibold text-foreground truncate">{evento.nome_evento}</h3>
                  <div className="flex items-center gap-3 mt-1">
                    <span className="flex items-center gap-1 text-xs text-muted-foreground"><Users size={12} />{evento.total_equipes} equipes</span>
                    <span className="flex items-center gap-1 text-xs text-muted-foreground"><Calendar size={12} />{formatDate(evento.created_at)}</span>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <span className={`text-[10px] font-medium px-2 py-0.5 rounded-full ${evento.status === "ativo" ? "bg-success/10 text-success" : "bg-muted text-muted-foreground"}`}>{evento.status}</span>
                  <ChevronRight size={16} className="text-muted-foreground" />
                </div>
              </button>
              <div className="border-t border-border px-4 py-2 flex items-center justify-between">
                <span className="text-[11px] text-muted-foreground font-mono truncate">/evento/{evento.slug}</span>
                <button onClick={(e) => { e.stopPropagation(); copyLink(evento.slug); }} className="flex items-center gap-1 text-xs text-primary font-medium px-2 py-1 rounded-lg hover:bg-primary/5 transition-colors">
                  {copiedSlug === evento.slug ? (<><Check size={12} />Copiado</>) : (<><Copy size={12} />Copiar link</>)}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <button onClick={() => router.push("/admin/setup")} className="flex items-center justify-center gap-2 w-full rounded-xl bg-primary px-6 py-4 text-base font-semibold text-primary-foreground transition-transform active:scale-95">
        <Plus size={20} />
        Criar Novo Evento
      </button>
    </div>
  );
}
