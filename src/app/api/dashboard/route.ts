import { NextRequest } from "next/server";
import { verifyToken } from "@/lib/auth";
import {
  getUsuarioById,
  getEquipes,
  getUsuariosByEquipe,
  calcularRanking,
} from "@/lib/sheets";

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
    if (!decoded) {
      return Response.json(
        { success: false, error: "Token inválido" },
        { status: 401 }
      );
    }

    const usuario = await getUsuarioById(decoded.user_id);
    const equipes = await getEquipes();
    const equipe = equipes.find((e) => e.equipe_id === decoded.equipe_id);
    const membros = await getUsuariosByEquipe(decoded.equipe_id);
    const ranking = await calcularRanking();

    const myRanking = ranking.find((r) => r.equipe_id === decoded.equipe_id);

    return Response.json({
      success: true,
      data: {
        usuario: {
          nome: usuario?.nome || "Participante",
          role: decoded.role,
          equipe_id: decoded.equipe_id,
        },
        equipe: {
          nome_equipe: equipe?.nome_equipe || "Equipe",
          cor_hex: equipe?.cor_hex || "#6366f1",
        },
        pontos_equipe: myRanking?.pontos_total || 0,
        posicao: myRanking?.posicao || 0,
        total_equipes: equipes.length,
        membros_equipe: membros.length,
      },
    });
  } catch (error) {
    console.error("Erro no dashboard:", error);
    return Response.json(
      { success: false, error: "Erro interno do servidor" },
      { status: 500 }
    );
  }
}
