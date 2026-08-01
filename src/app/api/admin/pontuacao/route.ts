import { NextRequest } from "next/server";
import { verifyToken } from "@/lib/auth";
import { createPontuacao } from "@/lib/sheets";
import type { ScoreType } from "@/lib/types";

export async function POST(request: NextRequest) {
  try {
    const authHeader = request.headers.get("Authorization");
    if (!authHeader?.startsWith("Bearer ")) {
      return Response.json(
        { success: false, error: "Token não fornecido" },
        { status: 401 }
      );
    }

    const token = authHeader.slice(7);
    const decoded = verifyToken(token);
    if (!decoded || decoded.role !== "ROLE_ADM") {
      return Response.json(
        { success: false, error: "Acesso negado" },
        { status: 403 }
      );
    }

    const body = await request.json();
    const { equipe_id, pontos, motivo, tipo } = body;

    if (!equipe_id || pontos === undefined || !motivo || !tipo) {
      return Response.json(
        { success: false, error: "Todos os campos são obrigatórios" },
        { status: 400 }
      );
    }

    const logId = `log_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    await createPontuacao({
      log_id: logId,
      equipe_id,
      jogo_id: "manual",
      pontos: Number(pontos),
      tipo: tipo as ScoreType,
      motivo,
      timestamp: new Date().toISOString(),
    });

    return Response.json({
      success: true,
      data: { log_id: logId },
    });
  } catch (error) {
    console.error("Erro na pontuação:", error);
    return Response.json(
      { success: false, error: "Erro interno do servidor" },
      { status: 500 }
    );
  }
}
