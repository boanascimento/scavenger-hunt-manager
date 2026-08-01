import { NextRequest } from "next/server";
import { verifyToken } from "@/lib/auth";
import { getEventos, getEquipes, getUsuarios, getPontuacoes } from "@/lib/sheets";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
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

    const { id } = await params;

    const eventos = await getEventos();
    const evento = eventos.find((e) => e.id_evento === id);

    if (!evento) {
      return Response.json(
        { success: false, error: "Evento não encontrado" },
        { status: 404 }
      );
    }

    const equipes = await getEquipes();
    const usuarios = await getUsuarios();
    const pontuacoes = await getPontuacoes();

    // Build detailed team data
    const equipesDetalhes = equipes.map((equipe) => {
      const membros = usuarios
        .filter((u) => u.equipe_id === equipe.equipe_id)
        .map((u) => ({
          id_usuario: u.id_usuario,
          nome: u.nome,
          email: u.email,
          role: u.role,
          created_at: u.created_at,
        }));

      const teamPontuacoes = pontuacoes
        .filter((p) => p.equipe_id === equipe.equipe_id)
        .sort((a, b) => (b.timestamp || "").localeCompare(a.timestamp || ""));

      const pontos_total = teamPontuacoes.reduce(
        (sum, p) => sum + (Number(p.pontos) || 0),
        0
      );

      return {
        equipe_id: equipe.equipe_id,
        nome_equipe: equipe.nome_equipe,
        cor_hex: equipe.cor_hex,
        lider_id: equipe.lider_id,
        vice_id: equipe.vice_id,
        membros,
        pontos_total,
        pontuacoes: teamPontuacoes.slice(0, 15).map((p) => ({
          log_id: p.log_id,
          pontos: p.pontos,
          tipo: p.tipo,
          motivo: p.motivo,
          timestamp: p.timestamp,
        })),
      };
    });

    // Sort by points descending
    equipesDetalhes.sort((a, b) => b.pontos_total - a.pontos_total);

    return Response.json({
      success: true,
      data: {
        evento: {
          id_evento: evento.id_evento,
          nome_evento: evento.nome_evento,
          slug: evento.slug,
          status: evento.status,
          created_at: evento.created_at,
        },
        equipes: equipesDetalhes,
        stats: {
          total_equipes: equipes.length,
          total_participantes: usuarios.filter((u) => u.role !== "ROLE_ADM").length,
          total_pontos: pontuacoes.reduce((s, p) => s + (Number(p.pontos) || 0), 0),
        },
      },
    });
  } catch (error) {
    console.error("Erro ao buscar detalhe do evento:", error);
    return Response.json(
      { success: false, error: "Erro interno do servidor" },
      { status: 500 }
    );
  }
}
