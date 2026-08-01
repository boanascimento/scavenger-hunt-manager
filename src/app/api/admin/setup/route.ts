import { NextRequest } from "next/server";
import { createToken } from "@/lib/auth";
import {
  createEvento,
  createEquipe,
  createUsuario,
  initializeSheetHeaders,
} from "@/lib/sheets";
import { ROLES } from "@/lib/types";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { nome_evento, slug, pin_adm, equipes } = body;

    // Validate
    if (!nome_evento || !slug || !pin_adm || !equipes || equipes.length < 2) {
      return Response.json(
        { success: false, error: "Dados incompletos. Mínimo 2 equipes." },
        { status: 400 }
      );
    }

    if (pin_adm.length < 4) {
      return Response.json(
        { success: false, error: "PIN deve ter pelo menos 4 dígitos" },
        { status: 400 }
      );
    }

    // Initialize sheet headers (idempotent)
    await initializeSheetHeaders();

    // Create event
    const eventoId = `evt_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    await createEvento({
      id_evento: eventoId,
      nome_evento,
      slug,
      pin_adm,
      status: "ativo",
      created_at: new Date().toISOString(),
    });

    // Create teams
    for (const equipe of equipes) {
      const equipeId = `eq_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      await createEquipe({
        equipe_id: equipeId,
        nome_equipe: equipe.nome_equipe,
        cor_hex: equipe.cor_hex,
        lider_id: "",
        vice_id: "",
      });
    }

    // Create admin user
    const adminId = `adm_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    await createUsuario({
      id_usuario: adminId,
      nome: "Administrador",
      email: `admin@${slug}.gincana`,
      equipe_id: "ADM",
      role: ROLES.ADM,
      device_uuid: "admin-device",
      created_at: new Date().toISOString(),
    });

    // Generate admin token
    const token = createToken({
      user_id: adminId,
      equipe_id: "ADM",
      role: ROLES.ADM,
      device_uuid: "admin-device",
    });

    return Response.json({
      success: true,
      data: {
        evento_id: eventoId,
        token,
        link: `/evento/${slug}`,
      },
    });
  } catch (error) {
    console.error("Erro no setup:", error);
    return Response.json(
      { success: false, error: "Erro interno do servidor" },
      { status: 500 }
    );
  }
}
