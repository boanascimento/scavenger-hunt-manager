import { NextRequest } from "next/server";
import { verifyToken } from "@/lib/auth";
import { getDesafios } from "@/lib/sheets";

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

    const desafios = await getDesafios();

    // Members only see active challenges (not finalized, hide hash)
    const desafiosVisiveis = desafios
      .filter((d) => d.status === "ativo")
      .map((d) => ({
        desafio_id: d.desafio_id,
        nome: d.nome,
        descricao: d.descricao,
        pontos: d.pontos,
        status: d.status,
        data_fim: d.data_fim,
        resgatado_por: d.resgatado_por ? true : false, // don't expose who, just if claimed
      }));

    return Response.json({
      success: true,
      data: { desafios: desafiosVisiveis },
    });
  } catch (error) {
    console.error("Erro ao listar desafios (membro):", error);
    return Response.json(
      { success: false, error: "Erro interno do servidor" },
      { status: 500 }
    );
  }
}
