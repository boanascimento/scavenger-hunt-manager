import { NextRequest } from "next/server";
import { verifyToken } from "@/lib/auth";
import { getEquipes, getUsuarios, getVotos } from "@/lib/sheets";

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

    const equipes = await getEquipes();
    const usuarios = await getUsuarios();
    const votos = await getVotos();

    // Build results grouped by team
    const resultados = equipes.map((equipe) => {
      const teamVotos = votos.filter((v) => v.equipe_id === equipe.equipe_id);

      // Count votes per candidate
      const voteCounts: Record<string, number> = {};
      for (const voto of teamVotos) {
        voteCounts[voto.email_candidato] =
          (voteCounts[voto.email_candidato] || 0) + 1;
      }

      // Map to candidate info and sort by votes desc
      const candidateResults = Object.entries(voteCounts)
        .map(([email, total]) => {
          const user = usuarios.find((u) => u.email === email);
          return {
            email_candidato: email,
            nome: user?.nome || email,
            total,
          };
        })
        .sort((a, b) => b.total - a.total);

      return {
        equipe_id: equipe.equipe_id,
        nome_equipe: equipe.nome_equipe,
        cor_hex: equipe.cor_hex,
        votos: candidateResults,
        total_votos: teamVotos.length,
      };
    });

    return Response.json({
      success: true,
      data: { resultados },
    });
  } catch (error) {
    console.error("Erro nos resultados de votação:", error);
    return Response.json(
      { success: false, error: "Erro interno do servidor" },
      { status: 500 }
    );
  }
}
