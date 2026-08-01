import { NextRequest } from "next/server";
import { verifyToken } from "@/lib/auth";
import { revalidateTag } from "next/cache";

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

    // Invalidate cached data (Next.js 16 requires 2nd arg)
    revalidateTag("ranking", "max");
    revalidateTag("equipes", "max");
    revalidateTag("pontuacoes", "max");

    return Response.json({
      success: true,
      data: { message: "Cache invalidado com sucesso" },
    });
  } catch (error) {
    console.error("Erro no sync:", error);
    return Response.json(
      { success: false, error: "Erro interno do servidor" },
      { status: 500 }
    );
  }
}
