import { calcularRanking } from "@/lib/sheets";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const ranking = await calcularRanking();

    return Response.json({
      success: true,
      data: { ranking },
    });
  } catch (error) {
    console.error("Erro ao calcular ranking:", error);
    return Response.json(
      { success: false, error: "Erro interno do servidor" },
      { status: 500 }
    );
  }
}
