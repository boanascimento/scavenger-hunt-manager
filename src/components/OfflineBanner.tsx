"use client";

import { useEffect, useState } from "react";
import { WifiOff } from "lucide-react";

export default function OfflineBanner() {
  const [isOffline, setIsOffline] = useState(false);

  useEffect(() => {
    const handleOnline = () => setIsOffline(false);
    const handleOffline = () => setIsOffline(true);

    // Check initial state
    setIsOffline(!navigator.onLine);

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);

    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, []);

  if (!isOffline) return null;

  return (
    <div
      className="offline-banner fixed top-0 left-0 right-0 z-[100] flex items-center justify-center gap-2 bg-warning/90 px-4 py-2 text-sm font-medium text-black safe-top"
      role="alert"
      aria-live="assertive"
    >
      <WifiOff size={16} />
      <span>Sem conexão — dados em cache</span>
    </div>
  );
}
