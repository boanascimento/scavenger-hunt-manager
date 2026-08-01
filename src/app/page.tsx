"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { getToken, decodeTokenPayload } from "@/lib/device";
import { Flame, Shield, Link2 } from "lucide-react";

export default function LandingPage() {
  const router = useRouter();
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    const token = getToken();

    if (token) {
      const payload = decodeTokenPayload(token);

      if (payload && typeof payload.exp === "number" && payload.exp > Date.now()) {
        // ADM goes to events list, members go to dashboard
        if (payload.role === "ROLE_ADM") {
          router.replace("/admin/eventos");
        } else {
          router.replace("/dashboard");
        }
        return;
      }
    }

    setChecking(false);
  }, [router]);

  if (checking) {
    return (
      <div className="flex flex-1 items-center justify-center min-h-screen">
        <div className="animate-pulse">
          <Flame size={48} className="text-primary" />
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-1 flex-col items-center justify-center min-h-screen px-6 text-center">
      {/* Logo */}
      <div className="mb-8 flex items-center justify-center rounded-full bg-primary/10 p-6">
        <Flame size={56} className="text-primary" />
      </div>

      {/* Title */}
      <h1 className="text-3xl font-bold tracking-tight text-foreground mb-3">
        Gincana de Acampamento
      </h1>
      <p className="text-muted-foreground text-base max-w-sm mb-10">
        Gerencie eventos, equipes e pontuações da sua gincana.
      </p>

      {/* Actions */}
      <div className="flex flex-col gap-4 w-full max-w-xs">
        {/* Admin login */}
        <button
          onClick={() => router.push("/admin/login")}
          className="flex items-center justify-center gap-2 w-full rounded-xl bg-primary px-6 py-4 text-base font-semibold text-primary-foreground transition-transform active:scale-95"
        >
          <Shield size={20} />
          Entrar como Administrador
        </button>

        {/* Divider */}
        <div className="flex items-center gap-3 my-2">
          <div className="flex-1 h-px bg-border" />
          <span className="text-xs text-muted-foreground">ou</span>
          <div className="flex-1 h-px bg-border" />
        </div>

        {/* Join via invite */}
        <div className="rounded-xl border border-border bg-card p-4 text-left">
          <div className="flex items-center gap-2 mb-2">
            <Link2 size={16} className="text-muted-foreground" />
            <span className="text-sm font-medium text-foreground">
              Entrar com convite
            </span>
          </div>
          <p className="text-xs text-muted-foreground">
            Recebeu um link de convite do organizador? Acesse-o diretamente no navegador para entrar no evento da sua gincana.
          </p>
        </div>
      </div>
    </div>
  );
}
