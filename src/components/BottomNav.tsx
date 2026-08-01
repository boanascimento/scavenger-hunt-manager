"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, Vote, QrCode, Trophy, Gamepad2, Zap, Settings } from "lucide-react";
import { getToken, decodeTokenPayload } from "@/lib/device";

const navItems = [
  { href: "/dashboard", label: "Início", icon: Home, requiresRole: null },
  { href: "/admin/eventos", label: "Evento", icon: Settings, requiresRole: "adm" },
  { href: "/jogos", label: "Jogos", icon: Gamepad2, requiresRole: null },
  { href: "/desafios", label: "Desafios", icon: Zap, requiresRole: null },
  { href: "/votacao", label: "Votação", icon: Vote, requiresRole: null },
  { href: "/desafio/escanear", label: "QR Code", icon: QrCode, requiresRole: "scanner" },
  { href: "/telao", label: "Ranking", icon: Trophy, requiresRole: null },
];

// Roles that can access the QR scanner
const SCANNER_ROLES = ["ROLE_VICE", "ROLE_LIDER", "ROLE_ADM"];

export default function BottomNav() {
  const pathname = usePathname();
  const [userRole, setUserRole] = useState<string | null>(null);

  useEffect(() => {
    const token = getToken();
    if (token) {
      const payload = decodeTokenPayload(token);
      if (payload && payload.role) {
        setUserRole(payload.role as string);
      }
    }
  }, []);

  // Hide nav only on landing, event entry, and registration pages
  const hiddenPaths = ["/evento", "/cadastro"];
  const shouldHide =
    pathname === "/" ||
    hiddenPaths.some((p) => pathname.startsWith(p));

  if (shouldHide) return null;

  // Filter items based on role
  const visibleItems = navItems.filter((item) => {
    if (item.requiresRole === "scanner") {
      return userRole ? SCANNER_ROLES.includes(userRole) : false;
    }
    if (item.requiresRole === "adm") {
      return userRole === "ROLE_ADM";
    }
    return true;
  });

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-50 border-t border-border bg-card safe-bottom">
      <ul className="flex items-center justify-around px-2 py-1">
        {visibleItems.map((item) => {
          const isActive = pathname === item.href || pathname.startsWith(item.href + "/");
          const Icon = item.icon;

          return (
            <li key={item.href}>
              <Link
                href={item.href}
                className={`flex flex-col items-center justify-center gap-1 px-3 py-2 min-h-[48px] min-w-[48px] rounded-lg transition-colors ${
                  isActive
                    ? "text-primary"
                    : "text-muted-foreground hover:text-foreground"
                }`}
                aria-current={isActive ? "page" : undefined}
              >
                <Icon size={22} strokeWidth={isActive ? 2.5 : 2} />
                <span className="text-[10px] font-medium leading-none">
                  {item.label}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
