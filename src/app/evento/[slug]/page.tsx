"use client";

import { useEffect, useState } from "react";
import { useRouter, useParams } from "next/navigation";
import { getToken, decodeTokenPayload } from "@/lib/device";
import { Flame, Users, Loader2 } from "lucide-react";

interface EventoData {
  id_evento: string;
  nome_evento: string;
  slug: string;
  status: string;
}

interface EquipeData {
  equipe_id: string;
  nome_equipe: string;
  cor_hex: string;
}

export default function EventoPage() {
  const router = useRouter();
  const params = useParams();
  const slug = params.slug as string;

  const [evento, setEvento] = useState<EventoData | null>(null);
  const [equipes, setEquipes] = useState<EquipeData[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    // If user already has a valid token, redirect to dashboard
    const token = getToken();
    if (token) {
      const payload = decodeTokenPayload(token);
      if (payload && typeof payload.exp === "number" && payload.exp > Date.now()) {
        router.replace("/dashboard");
        return;
      }
    }

    // Fetch event data
    async function fetchEvento() {
      try {
        const res = await fetch(`/api/evento/${slug}`);
        const data = await res.json();

        if (!data.success) {
          setError(data.error || "Evento não encontrado");
          return;
        }

        setEvento(data.data.evento);
        setEquipes(data.data.equipes);
      } catch {
        setError("Erro ao carregar evento");
      } finally {
        setLoading(false);
      }
    }

    fetchEvento();
  }, [slug, router]);

  if (loading) {
    return (
      <div className="flex flex-1 items-center justify-center min-h-screen">
        <Loader2 size={32} className="animate-spin text-primary" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center min-h-screen px-6 text-center">
        <Flame size={48} className="text-destructive mb-4" />
        <h1 className="text-xl font-bold mb-2">Evento não encontrado</h1>
        <p className="text-muted-foreground text-sm">{error}</p>
      </div>
    );
  }

  return (
    <div className="flex flex-1 flex-col items-center justify-center min-h-screen px-6 text-center">
      {/* Event header */}
      <div className="mb-8">
        <div className="mb-4 flex items-center justify-center rounded-full bg-primary/10 p-5 mx-auto w-fit">
          <Flame size={40} className="text-primary" />
        </div>
        <h1 className="text-2xl font-bold tracking-tight mb-2">
          {evento?.nome_evento}
        </h1>
        <p className="text-muted-foreground text-sm">
          Escolha sua equipe e entre na gincana!
        </p>
      </div>

      {/* Teams preview */}
      {equipes.length > 0 && (
        <div className="w-full max-w-sm mb-8">
          <div className="flex items-center gap-2 mb-3 justify-center">
            <Users size={16} className="text-muted-foreground" />
            <span className="text-xs text-muted-foreground uppercase tracking-wide font-medium">
              {equipes.length} equipes disponíveis
            </span>
          </div>
          <div className="flex flex-wrap gap-2 justify-center">
            {equipes.map((equipe) => (
              <span
                key={equipe.equipe_id}
                className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium border border-border"
              >
                <span
                  className="w-2.5 h-2.5 rounded-full"
                  style={{ backgroundColor: equipe.cor_hex }}
                />
                {equipe.nome_equipe}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* CTA */}
      <button
        onClick={() => router.push(`/cadastro?evento=${slug}`)}
        className="w-full max-w-xs rounded-xl bg-primary px-6 py-4 text-base font-semibold text-primary-foreground transition-transform active:scale-95"
      >
        Participar da Gincana
      </button>
    </div>
  );
}
