"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { getToken, decodeTokenPayload, setToken } from "@/lib/device";
import { Shield, Loader2, Eye, EyeOff } from "lucide-react";

export default function AdminLoginPage() {
  const router = useRouter();
  const [pin, setPin] = useState("");
  const [showPin, setShowPin] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    // If already logged in as ADM, redirect to events list
    const token = getToken();
    if (token) {
      const payload = decodeTokenPayload(token);
      if (
        payload &&
        typeof payload.exp === "number" &&
        payload.exp > Date.now() &&
        payload.role === "ROLE_ADM"
      ) {
        router.replace("/admin/eventos");
        return;
      }
    }
  }, [router]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!pin.trim()) return;

    setLoading(true);
    setError("");

    try {
      const res = await fetch("/api/auth/admin-login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pin: pin.trim() }),
      });

      const data = await res.json();

      if (data.success && data.data?.token) {
        setToken(data.data.token);
        router.replace("/admin/eventos");
      } else {
        setError(data.error || "PIN incorreto");
      }
    } catch {
      setError("Erro de conexão. Tente novamente.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex flex-1 flex-col items-center justify-center min-h-screen px-6">
      <div className="w-full max-w-xs">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="mb-4 flex items-center justify-center rounded-full bg-primary/10 p-5 mx-auto w-fit">
            <Shield size={40} className="text-primary" />
          </div>
          <h1 className="text-2xl font-bold tracking-tight">Área Admin</h1>
          <p className="text-muted-foreground text-sm mt-2">
            Digite o PIN mestre para acessar o painel de administração
          </p>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="relative">
            <input
              type={showPin ? "text" : "password"}
              inputMode="numeric"
              value={pin}
              onChange={(e) => setPin(e.target.value)}
              placeholder="Digite o PIN"
              maxLength={8}
              className="w-full rounded-xl border border-border bg-card px-4 py-4 text-center text-lg font-mono tracking-widest text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/50"
              autoFocus
            />
            <button
              type="button"
              onClick={() => setShowPin(!showPin)}
              className="absolute right-3 top-1/2 -translate-y-1/2 p-2 text-muted-foreground"
              aria-label={showPin ? "Ocultar PIN" : "Mostrar PIN"}
            >
              {showPin ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
          </div>

          {error && (
            <p className="text-destructive text-sm text-center" role="alert">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading || pin.length < 4}
            className="w-full rounded-xl bg-primary px-6 py-4 text-base font-semibold text-primary-foreground transition-transform active:scale-95 disabled:opacity-50 disabled:active:scale-100"
          >
            {loading ? (
              <Loader2 size={20} className="animate-spin mx-auto" />
            ) : (
              "Entrar"
            )}
          </button>
        </form>

        <button
          onClick={() => router.push("/")}
          className="mt-6 w-full text-center text-sm text-muted-foreground hover:text-foreground transition-colors"
        >
          ← Voltar ao início
        </button>
      </div>
    </div>
  );
}
