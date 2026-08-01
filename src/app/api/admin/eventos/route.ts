import { NextRequest } from "next/server";
import { verifyToken } from "@/lib/auth";
import { getEventos, getEquipes, getUsuarios } from "@/lib/sheets";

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

    const eventos = await getEventos();
    const equipes = await getEquipes();
    const usuarios = await getUsuarios();

    // Enrich events with team count and member count
    const eventosEnriquecidos = eventos.map((evento) => ({
      id_evento: evento.id_evento,
      nome_evento: evento.nome_evento,
      slug: evento.slug,
      status: evento.status,
      created_at: evento.created_at,
      total_equipes: equipes.length,
      total_participantes: usuarios.filter((u) => u.role !== "ROLE_ADM").length,
    }));

    return Response.json({
      success: true,
      data: { eventos: eventosEnriquecidos },
    });
  } catch (error) {
    console.error("Erro ao listar eventos:", error);
    return Response.json(
      { success: false, error: "Erro interno do servidor" },
      { status: 500 }
    );
  }
}
