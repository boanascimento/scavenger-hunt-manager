import { NextRequest } from "next/server";
import { verifyToken, hashDesafio } from "@/lib/auth";
import { getDesafios, createDesafio } from "@/lib/sheets";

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

    const desafios = await getDesafios();

    return Response.json({
      success: true,
      data: { desafios },
    });
  } catch (error) {
    console.error("Erro ao listar desafios:", error);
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
    if (!decoded || decoded.role !== "ROLE_ADM") {
      return Response.json(
        { success: false, error: "Acesso negado" },
        { status: 403 }
      );
    }

    const body = await request.json();
    const { nome, descricao, pontos, data_fim } = body;

    if (!nome || !pontos) {
      return Response.json(
        { success: false, error: "Nome e pontos são obrigatórios" },
        { status: 400 }
      );
    }

    const desafioId = `desafio_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    const hash = hashDesafio(desafioId);

    await createDesafio({
      desafio_id: desafioId,
      nome: nome.trim(),
      descricao: (descricao || "").trim(),
      hash,
      pontos: Number(pontos),
      status: "ativo",
      data_fim: data_fim || "",
      resgatado_por: "",
      timestamp: new Date().toISOString(),
    });

    return Response.json({
      success: true,
      data: {
        desafio_id: desafioId,
        nome: nome.trim(),
        descricao: (descricao || "").trim(),
        hash,
        pontos: Number(pontos),
        status: "ativo",
        data_fim: data_fim || "",
      },
    });
  } catch (error) {
    console.error("Erro ao criar desafio:", error);
    return Response.json(
      { success: false, error: "Erro interno do servidor" },
      { status: 500 }
    );
  }
}
