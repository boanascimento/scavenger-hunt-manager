"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { getToken, decodeTokenPayload, clearToken } from "@/lib/device";
import { Loader2 } from "lucide-react";

/**
 * /admin now redirects to /admin/eventos (the events listing).
 * Kept for backwards compatibility.
 */
export default function AdminRedirectPage() {
  const router = useRouter();

  useEffect(() => {
    const token = getToken();

    if (!token) {
      router.replace("/admin/login");
      return;
    }

    const payload = decodeTokenPayload(token);
    if (!payload || typeof payload.exp !== "number" || payload.exp <= Date.now()) {
      clearToken();
      router.replace("/admin/login");
      return;
    }

    if (payload.role !== "ROLE_ADM") {
      router.replace("/dashboard");
      return;
    }

    router.replace("/admin/eventos");
  }, [router]);

  return (
    <div className="flex flex-1 items-center justify-center min-h-screen">
      <Loader2 size={32} className="animate-spin text-primary" />
    </div>
  );
}
