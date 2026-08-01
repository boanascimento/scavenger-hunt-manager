import { NextRequest } from "next/server";
import { verifyToken } from "@/lib/auth";
import { claimDesafio, createPontuacao } from "@/lib/sheets";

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
    if (!decoded) {
      return Response.json(
        { success: false, error: "Token inválido" },
        { status: 401 }
      );
    }

    // Only VICE, LIDER, ADM can scan
    if (
      decoded.role !== "ROLE_VICE" &&
      decoded.role !== "ROLE_LIDER" &&
      decoded.role !== "ROLE_ADM"
    ) {
      return Response.json(
        { success: false, error: "Sem permissão para resgatar desafios" },
        { status: 403 }
      );
    }

    const body = await request.json();
    const { qr_hash } = body;

    if (!qr_hash) {
      return Response.json(
        { success: false, error: "Código QR não fornecido" },
        { status: 400 }
      );
    }

    // Attempt atomic claim
    const result = await claimDesafio(qr_hash, decoded.equipe_id);

    if (!result.success) {
      return Response.json(
        { success: false, error: "Desafio já resgatado ou não encontrado" },
        { status: 409 }
      );
    }

    // Register points
    if (result.desafio) {
      const logId = `log_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
      await createPontuacao({
        log_id: logId,
        equipe_id: decoded.equipe_id,
        jogo_id: result.desafio.desafio_id,
        pontos: result.desafio.pontos,
        tipo: "desafio",
        motivo: `Desafio surpresa: ${result.desafio.nome}`,
        timestamp: new Date().toISOString(),
      });
    }

    return Response.json({
      success: true,
      data: {
        nome: result.desafio?.nome,
        pontos: result.desafio?.pontos,
      },
    });
  } catch (error) {
    console.error("Erro no claim de desafio:", error);
    return Response.json(
      { success: false, error: "Erro interno do servidor" },
      { status: 500 }
    );
  }
}
