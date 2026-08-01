import { NextRequest } from "next/server";
import { verifyToken } from "@/lib/auth";
import { getDesafios, findRowIndex, getColumnLetter, updateCell } from "@/lib/sheets";

export async function PATCH(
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
    const body = await request.json();
    const { status } = body;

    if (!status || !["ativo", "finalizado"].includes(status)) {
      return Response.json(
        { success: false, error: "Status inválido" },
        { status: 400 }
      );
    }

    // Verify desafio exists
    const desafios = await getDesafios();
    const desafio = desafios.find((d) => d.desafio_id === id);
    if (!desafio) {
      return Response.json(
        { success: false, error: "Desafio não encontrado" },
        { status: 404 }
      );
    }

    // Update status
    const rowIndex = await findRowIndex("Desafios_Surpresa", "desafio_id", id);
    if (rowIndex === -1) {
      return Response.json(
        { success: false, error: "Desafio não encontrado na planilha" },
        { status: 404 }
      );
    }

    const statusCol = await getColumnLetter("Desafios_Surpresa", "status");
    if (statusCol) {
      await updateCell("Desafios_Surpresa", statusCol, rowIndex, status);
    }

    return Response.json({
      success: true,
      data: { desafio_id: id, status },
    });
  } catch (error) {
    console.error("Erro ao atualizar desafio:", error);
    return Response.json(
      { success: false, error: "Erro interno do servidor" },
      { status: 500 }
    );
  }
}
