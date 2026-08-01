import { NextRequest } from "next/server";
import { verifyToken } from "@/lib/auth";
import { calcularRanking, getEquipes, getUsuarios, getPontuacoes } from "@/lib/sheets";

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

    const ranking = await calcularRanking();
    const equipes = await getEquipes();
    const usuarios = await getUsuarios();
    const pontuacoes = await getPontuacoes();

    // Build equipes with members and recent score logs
    const equipesDetalhes = equipes.map((e) => {
      const membros = usuarios
        .filter((u) => u.equipe_id === e.equipe_id)
        .map((u) => ({
          id_usuario: u.id_usuario,
          nome: u.nome,
          email: u.email,
          role: u.role,
          created_at: u.created_at,
        }));

      const logs = pontuacoes
        .filter((p) => p.equipe_id === e.equipe_id)
        .sort((a, b) => (b.timestamp || "").localeCompare(a.timestamp || ""))
        .slice(0, 10)
        .map((p) => ({
          pontos: p.pontos,
          tipo: p.tipo,
          motivo: p.motivo,
          timestamp: p.timestamp,
        }));

      return {
        equipe_id: e.equipe_id,
        nome_equipe: e.nome_equipe,
        cor_hex: e.cor_hex,
        lider_id: e.lider_id,
        vice_id: e.vice_id,
        membros,
        pontuacoes_recentes: logs,
      };
    });

    return Response.json({
      success: true,
      data: {
        ranking,
        equipes: equipesDetalhes,
      },
    });
  } catch (error) {
    console.error("Erro no ranking admin:", error);
    return Response.json(
      { success: false, error: "Erro interno do servidor" },
      { status: 500 }
    );
  }
}
