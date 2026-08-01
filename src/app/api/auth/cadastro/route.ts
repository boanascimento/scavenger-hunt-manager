import { NextRequest } from "next/server";
import { createToken } from "@/lib/auth";
import { getEventoBySlug, getUsuarioByEmail, createUsuario } from "@/lib/sheets";
import { ROLES } from "@/lib/types";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { nome, email, equipe_id, device_uuid, evento_slug } = body;

    // Validate inputs
    if (!nome || !email || !equipe_id || !device_uuid || !evento_slug) {
      return Response.json(
        { success: false, error: "Todos os campos são obrigatórios" },
        { status: 400 }
      );
    }

    // Verify event exists
    const evento = await getEventoBySlug(evento_slug);
    if (!evento) {
      return Response.json(
        { success: false, error: "Evento não encontrado" },
        { status: 404 }
      );
    }

    // Check if user already exists
    const existingUser = await getUsuarioByEmail(email);
    if (existingUser) {
      // User exists - generate new token for them
      const token = createToken({
        user_id: existingUser.id_usuario,
        equipe_id: existingUser.equipe_id,
        role: existingUser.role,
        device_uuid,
      });

      return Response.json({
        success: true,
        data: { token, user_id: existingUser.id_usuario },
      });
    }

    // Create new user
    const userId = `user_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    const newUser = {
      id_usuario: userId,
      nome,
      email,
      equipe_id,
      role: ROLES.MEMBRO,
      device_uuid,
      created_at: new Date().toISOString(),
    };

    await createUsuario(newUser);

    // Generate token
    const token = createToken({
      user_id: userId,
      equipe_id,
      role: ROLES.MEMBRO,
      device_uuid,
    });

    return Response.json({
      success: true,
      data: { token, user_id: userId },
    });
  } catch (error) {
    console.error("Erro no cadastro:", error);
    return Response.json(
      { success: false, error: "Erro interno do servidor" },
      { status: 500 }
    );
  }
}
