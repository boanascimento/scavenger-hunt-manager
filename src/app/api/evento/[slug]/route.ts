import { NextRequest } from "next/server";
import { getEventoBySlug, getEquipes } from "@/lib/sheets";

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await params;

    const evento = await getEventoBySlug(slug);
    if (!evento) {
      return Response.json(
        { success: false, error: "Evento não encontrado" },
        { status: 404 }
      );
    }

    const equipes = await getEquipes();

    return Response.json({
      success: true,
      data: {
        evento: {
          id_evento: evento.id_evento,
          nome_evento: evento.nome_evento,
          slug: evento.slug,
          status: evento.status,
        },
        equipes: equipes.map((e) => ({
          equipe_id: e.equipe_id,
          nome_equipe: e.nome_equipe,
          cor_hex: e.cor_hex,
        })),
      },
    });
  } catch (error) {
    console.error("Erro ao buscar evento:", error);
    return Response.json(
      { success: false, error: "Erro interno do servidor" },
      { status: 500 }
    );
  }
}
