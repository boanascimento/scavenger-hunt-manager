import { NextRequest } from "next/server";
import { verifyToken } from "@/lib/auth";
import {
  getUsuarioByEmail,
  updateEquipeLider,
  updateEquipeVice,
  getUsuarios,
  findRowIndex,
  getColumnLetter,
  updateCell,
} from "@/lib/sheets";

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

    const body = await request.json();
    const { equipe_id, lider_email, vice_email } = body;

    if (!equipe_id || !lider_email) {
      return Response.json(
        { success: false, error: "Equipe e líder são obrigatórios" },
        { status: 400 }
      );
    }

    // Find users
    const lider = await getUsuarioByEmail(lider_email);
    if (!lider) {
      return Response.json(
        { success: false, error: "Líder não encontrado" },
        { status: 404 }
      );
    }

    // Update equipe lider
    await updateEquipeLider(equipe_id, lider.id_usuario);

    // Update user role to LIDER
    const liderRow = await findRowIndex("Usuarios", "email", lider_email);
    if (liderRow !== -1) {
      const roleCol = await getColumnLetter("Usuarios", "role");
      if (roleCol) await updateCell("Usuarios", roleCol, liderRow, "ROLE_LIDER");
    }

    // Handle vice if provided
    if (vice_email) {
      const vice = await getUsuarioByEmail(vice_email);
      if (vice) {
        await updateEquipeVice(equipe_id, vice.id_usuario);

        // Update user role to VICE
        const viceRow = await findRowIndex("Usuarios", "email", vice_email);
        if (viceRow !== -1) {
          const roleCol = await getColumnLetter("Usuarios", "role");
          if (roleCol) await updateCell("Usuarios", roleCol, viceRow, "ROLE_VICE");
        }
      }
    }

    return Response.json({
      success: true,
      data: { message: "Liderança definida com sucesso" },
    });
  } catch (error) {
    console.error("Erro ao definir liderança:", error);
    return Response.json(
      { success: false, error: "Erro interno do servidor" },
      { status: 500 }
    );
  }
}
