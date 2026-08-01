"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import jsQR from "jsqr";
import { getToken, decodeTokenPayload, clearToken } from "@/lib/device";
import {
  Camera,
  Loader2,
  CheckCircle2,
  XCircle,
  RefreshCw,
} from "lucide-react";

export default function EscanearQRPage() {
  const router = useRouter();
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const scanIntervalRef = useRef<NodeJS.Timeout | null>(null);

  const [token, setTokenState] = useState<string | null>(null);
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState("");
  const [scanning, setScanning] = useState(false);
  const [result, setResult] = useState<{
    success: boolean;
    message: string;
    pontos?: number;
    desafio_nome?: string;
  } | null>(null);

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

    // Check role - only VICE, LIDER, ADM can scan
    const role = payload.role as string;
    if (role !== "ROLE_VICE" && role !== "ROLE_LIDER" && role !== "ROLE_ADM") {
      router.replace("/dashboard");
      return;
    }

    setTokenState(t);

    return () => {
      stopCamera();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [router]);

  async function startCamera() {
    setCameraError("");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "environment" },
      });

      streamRef.current = stream;

      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
        setCameraActive(true);
        startScanning();
      }
    } catch {
      setCameraError("Não foi possível acessar a câmera. Verifique as permissões.");
    }
  }

  function stopCamera() {
    if (scanIntervalRef.current) {
      clearInterval(scanIntervalRef.current);
      scanIntervalRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    setCameraActive(false);
  }

  function startScanning() {
    // Scan every 500ms for QR code data
    scanIntervalRef.current = setInterval(() => {
      captureFrame();
    }, 500);
  }

  function captureFrame() {
    if (!videoRef.current || !canvasRef.current) return;

    const video = videoRef.current;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    ctx.drawImage(video, 0, 0);

    const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);

    // Use jsQR for reliable cross-browser QR detection
    const code = jsQR(imageData.data, imageData.width, imageData.height, {
      inversionAttempts: "dontInvert",
    });

    if (code && code.data) {
      handleQRCodeDetected(code.data);
    }
  }

  async function handleQRCodeDetected(rawValue: string) {
    if (scanning || result) return;

    setScanning(true);
    stopCamera();

    // Vibration feedback
    if (navigator.vibrate) {
      navigator.vibrate([100, 50, 100]);
    }

    try {
      const res = await fetch("/api/desafio/claim", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ qr_hash: rawValue }),
      });

      const data = await res.json();

      if (data.success) {
        setResult({
          success: true,
          message: "Desafio resgatado com sucesso!",
          pontos: data.data?.pontos,
          desafio_nome: data.data?.nome,
        });
        // Success vibration
        if (navigator.vibrate) {
          navigator.vibrate(200);
        }
      } else {
        setResult({
          success: false,
          message: data.error || "Não foi possível resgatar o desafio.",
        });
      }
    } catch {
      setResult({
        success: false,
        message: "Erro de conexão. Tente novamente.",
      });
    } finally {
      setScanning(false);
    }
  }

  // Manual hash input for testing / fallback
  const [manualHash, setManualHash] = useState("");

  function handleManualSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (manualHash.trim()) {
      handleQRCodeDetected(manualHash.trim());
    }
  }

  function reset() {
    setResult(null);
    setManualHash("");
  }

  return (
    <div className="flex flex-col min-h-screen px-4 pt-6 pb-24">
      {/* Header */}
      <div className="text-center mb-6">
        <div className="mb-3 flex items-center justify-center rounded-full bg-primary/10 p-4 mx-auto w-fit">
          <Camera size={28} className="text-primary" />
        </div>
        <h1 className="text-xl font-bold">Escanear QR Code</h1>
        <p className="text-muted-foreground text-sm mt-1">
          Aponte a câmera para o QR Code do desafio surpresa
        </p>
      </div>

      {/* Result display */}
      {result && (
        <div className="w-full max-w-sm mx-auto mb-6">
          <div
            className={`rounded-xl border p-6 text-center ${
              result.success
                ? "border-success/30 bg-success/5"
                : "border-destructive/30 bg-destructive/5"
            }`}
          >
            {result.success ? (
              <CheckCircle2 size={40} className="text-success mx-auto mb-3" />
            ) : (
              <XCircle size={40} className="text-destructive mx-auto mb-3" />
            )}
            <p className="font-semibold text-foreground mb-1">
              {result.success ? result.desafio_nome || "Desafio" : "Falha"}
            </p>
            <p className="text-sm text-muted-foreground">{result.message}</p>
            {result.pontos && (
              <p className="mt-2 text-lg font-bold text-success">
                +{result.pontos} pontos
              </p>
            )}
          </div>
          <button
            onClick={reset}
            className="mt-4 flex items-center justify-center gap-2 w-full rounded-xl border border-border bg-card px-4 py-3 text-sm font-medium transition-colors active:bg-muted"
          >
            <RefreshCw size={16} />
            Escanear outro
          </button>
        </div>
      )}

      {/* Camera area */}
      {!result && (
        <div className="w-full max-w-sm mx-auto">
          {/* Video viewport */}
          <div className="relative rounded-xl overflow-hidden bg-card border border-border aspect-square mb-4">
            <video
              ref={videoRef}
              className="w-full h-full object-cover"
              playsInline
              muted
            />
            <canvas ref={canvasRef} className="hidden" />

            {!cameraActive && !scanning && (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-3">
                <Camera size={32} className="text-muted-foreground" />
                <button
                  onClick={startCamera}
                  className="rounded-xl bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground transition-transform active:scale-95"
                >
                  Abrir Câmera
                </button>
              </div>
            )}

            {scanning && (
              <div className="absolute inset-0 flex items-center justify-center bg-black/50">
                <Loader2 size={32} className="animate-spin text-primary" />
              </div>
            )}

            {cameraActive && (
              <div className="absolute inset-0 pointer-events-none">
                {/* Scan overlay */}
                <div className="absolute inset-[15%] border-2 border-primary/60 rounded-lg" />
              </div>
            )}
          </div>

          {cameraError && (
            <p className="text-destructive text-sm text-center mb-4" role="alert">
              {cameraError}
            </p>
          )}

          {/* Manual input fallback */}
          <div className="border-t border-border pt-4 mt-2">
            <p className="text-xs text-muted-foreground text-center mb-3">
              Ou insira o código manualmente:
            </p>
            <form onSubmit={handleManualSubmit} className="flex gap-2">
              <input
                type="text"
                value={manualHash}
                onChange={(e) => setManualHash(e.target.value)}
                placeholder="Código do desafio"
                className="flex-1 rounded-xl border border-border bg-card px-4 py-3 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/50"
              />
              <button
                type="submit"
                disabled={!manualHash.trim() || scanning}
                className="rounded-xl bg-primary px-4 py-3 text-sm font-semibold text-primary-foreground disabled:opacity-50 transition-transform active:scale-95"
              >
                OK
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
