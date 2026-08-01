import { NextRequest } from "next/server";
import { verifyToken } from "@/lib/auth";
import {
  getUsuariosByEquipe,
  hasVoted,
  createVoto,
} from "@/lib/sheets";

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

    // Check if already voted
    const usuario = (await getUsuariosByEquipe(decoded.equipe_id)).find(
      (u) => u.id_usuario === decoded.user_id
    );
    const alreadyVoted = usuario
      ? await hasVoted(decoded.equipe_id, usuario.email)
      : false;

    // Get team members as candidates
    const membros = await getUsuariosByEquipe(decoded.equipe_id);
    const candidatos = membros
      .filter((m) => m.id_usuario !== decoded.user_id) // Can't vote for yourself
      .map((m) => ({
        id_usuario: m.id_usuario,
        nome: m.nome,
        email: m.email,
      }));

    return Response.json({
      success: true,
      data: {
        candidatos,
        already_voted: alreadyVoted,
      },
    });
  } catch (error) {
    console.error("Erro na votação GET:", error);
    return Response.json(
      { success: false, error: "Erro interno do servidor" },
      { status: 500 }
    );
  }
}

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
    if (!decoded) {
      return Response.json(
        { success: false, error: "Token inválido" },
        { status: 401 }
      );
    }

    const body = await request.json();
    const { email_candidato } = body;

    if (!email_candidato) {
      return Response.json(
        { success: false, error: "Candidato não selecionado" },
        { status: 400 }
      );
    }

    // Get user email
    const membros = await getUsuariosByEquipe(decoded.equipe_id);
    const usuario = membros.find((m) => m.id_usuario === decoded.user_id);
    if (!usuario) {
      return Response.json(
        { success: false, error: "Usuário não encontrado" },
        { status: 404 }
      );
    }

    // Check if already voted
    const alreadyVoted = await hasVoted(decoded.equipe_id, usuario.email);
    if (alreadyVoted) {
      return Response.json(
        { success: false, error: "Você já votou nesta eleição" },
        { status: 409 }
      );
    }

    // Verify candidate is from same team
    const candidato = membros.find((m) => m.email === email_candidato);
    if (!candidato) {
      return Response.json(
        { success: false, error: "Candidato não pertence à sua equipe" },
        { status: 400 }
      );
    }

    // Create vote
    const votoId = `voto_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    await createVoto({
      voto_id: votoId,
      equipe_id: decoded.equipe_id,
      email_eleitor: usuario.email,
      email_candidato,
      timestamp: new Date().toISOString(),
    });

    return Response.json({
      success: true,
      data: { voto_id: votoId },
    });
  } catch (error) {
    console.error("Erro na votação POST:", error);
    return Response.json(
      { success: false, error: "Erro interno do servidor" },
      { status: 500 }
    );
  }
}
