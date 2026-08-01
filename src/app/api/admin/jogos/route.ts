import { NextRequest } from "next/server";
import { verifyToken } from "@/lib/auth";
import { getJogos, createJogo } from "@/lib/sheets";
import type { GameStatus } from "@/lib/types";

export async function GET(request: NextRequest) {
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

    const jogos = await getJogos();

    return Response.json({
      success: true,
      data: { jogos },
    });
  } catch (error) {
    console.error("Erro ao listar jogos:", error);
    return Response.json(
      { success: false, error: "Erro interno do servidor" },
      { status: 500 }
    );
  }
}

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
    const { nome_jogo, categoria, pts_1, pts_2, pts_3 } = body;

    if (!nome_jogo || !categoria) {
      return Response.json(
        { success: false, error: "Nome e categoria são obrigatórios" },
        { status: 400 }
      );
    }

    const jogoId = `jogo_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    await createJogo({
      jogo_id: jogoId,
      nome_jogo: nome_jogo.trim(),
      categoria: categoria.trim(),
      pts_1: Number(pts_1) || 0,
      pts_2: Number(pts_2) || 0,
      pts_3: Number(pts_3) || 0,
      status: "pendente" as GameStatus,
    });

    return Response.json({
      success: true,
      data: { jogo_id: jogoId },
    });
  } catch (error) {
    console.error("Erro ao criar jogo:", error);
    return Response.json(
      { success: false, error: "Erro interno do servidor" },
      { status: 500 }
    );
  }
}
