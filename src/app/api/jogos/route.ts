import { NextRequest } from "next/server";
import { verifyToken } from "@/lib/auth";
import { getJogos } from "@/lib/sheets";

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

    const jogos = await getJogos();

    // Members only see active/in-progress games
    const jogosVisiveis = jogos.filter(
      (j) => j.status === "pendente" || j.status === "em_andamento" || j.status === "finalizado"
    );

    return Response.json({
      success: true,
      data: { jogos: jogosVisiveis },
    });
  } catch (error) {
    console.error("Erro ao listar jogos (membro):", error);
    return Response.json(
      { success: false, error: "Erro interno do servidor" },
      { status: 500 }
    );
  }
}
