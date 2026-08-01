import { NextRequest } from "next/server";
import { createToken } from "@/lib/auth";
import { getEventos } from "@/lib/sheets";
import { ROLES } from "@/lib/types";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { pin } = body;

    if (!pin || pin.length < 4) {
      return Response.json(
        { success: false, error: "PIN deve ter pelo menos 4 dígitos" },
        { status: 400 }
      );
    }

    // Check against existing events' PINs or the master PIN from env
    const masterPin = process.env.ADMIN_MASTER_PIN || "";
    const eventos = await getEventos().catch(() => []);

    let authenticated = false;

    // Try master PIN from env (for first-time setup)
    if (masterPin && pin === masterPin) {
      authenticated = true;
    }

    // Try against any existing event PIN
    if (!authenticated && eventos.length > 0) {
      authenticated = eventos.some((e) => e.pin_adm === pin);
    }

    if (!authenticated) {
      return Response.json(
        { success: false, error: "PIN incorreto" },
        { status: 401 }
      );
    }

    // Generate ADM token
    const adminId = `adm_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    const token = createToken({
      user_id: adminId,
      equipe_id: "ADM",
      role: ROLES.ADM,
      device_uuid: "admin-device",
    });

    return Response.json({
      success: true,
      data: { token },
    });
  } catch (error) {
    console.error("Erro no login admin:", error);
    return Response.json(
      { success: false, error: "Erro interno do servidor" },
      { status: 500 }
    );
  }
}
