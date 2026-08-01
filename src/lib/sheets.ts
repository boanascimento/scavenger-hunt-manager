import { google } from "googleapis";
import type {
  Evento,
  Equipe,
  Usuario,
  Jogo,
  PontuacaoLog,
  Voto,
  DesafioSurpresa,
} from "./types";

// ============================================================
// Google Sheets API v4 Integration
// Uses Service Account JWT authentication
// ============================================================

// Sheet tab names (match the spec)
const SHEETS = {
  EVENTOS: "Eventos",
  EQUIPES: "Equipes",
  USUARIOS: "Usuarios",
  JOGOS: "Jogos",
  PONTUACOES_LOG: "Pontuacoes_Log",
  VOTOS: "Votos",
  DESAFIOS_SURPRESA: "Desafios_Surpresa",
} as const;

type SheetName = (typeof SHEETS)[keyof typeof SHEETS];

/**
 * Creates an authenticated Google Sheets client using Service Account JWT.
 */
function getAuthClient() {
  const credentials = {
    client_email: process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL || "",
    private_key: (process.env.GOOGLE_PRIVATE_KEY || "").replace(/\\n/g, "\n"),
  };

  const auth = new google.auth.JWT({
    email: credentials.client_email,
    key: credentials.private_key,
    scopes: ["https://www.googleapis.com/auth/spreadsheets"],
  });

  return auth;
}

/**
 * Returns the Google Sheets API instance.
 */
function getSheetsApi() {
  const auth = getAuthClient();
  return google.sheets({ version: "v4", auth });
}

/**
 * The spreadsheet ID from env.
 */
function getSpreadsheetId(): string {
  return process.env.GOOGLE_SPREADSHEET_ID || "";
}

// ============================================================
// Generic CRUD operations
// ============================================================

/**
 * Reads all rows from a sheet tab and returns them as typed objects.
 */
async function readSheet<T>(sheetName: SheetName): Promise<T[]> {
  const sheets = getSheetsApi();
  const spreadsheetId = getSpreadsheetId();

  const response = await sheets.spreadsheets.values.get({
    spreadsheetId,
    range: `${sheetName}!A:Z`,
  });

  const rows = response.data.values;
  if (!rows || rows.length < 2) return [];

  const headers = rows[0];
  const data = rows.slice(1);

  return data.map((row) => {
    const obj: Record<string, unknown> = {};
    headers.forEach((header, index) => {
      const value = row[index] ?? "";
      // Try to parse numeric fields
      if (value !== "" && !isNaN(Number(value)) && header.startsWith("pts_") || header === "pontos") {
        obj[header] = Number(value);
      } else {
        obj[header] = value;
      }
    });
    return obj as T;
  });
}

/**
 * Appends a new row to a sheet tab.
 */
async function appendRow(sheetName: SheetName, values: string[]): Promise<void> {
  const sheets = getSheetsApi();
  const spreadsheetId = getSpreadsheetId();

  await sheets.spreadsheets.values.append({
    spreadsheetId,
    range: `${sheetName}!A:Z`,
    valueInputOption: "USER_ENTERED",
    requestBody: {
      values: [values],
    },
  });
}

/**
 * Updates a specific cell in a sheet.
 * rowIndex is 1-based (row 1 = headers, row 2 = first data row).
 */
export async function updateCell(
  sheetName: SheetName,
  column: string,
  rowIndex: number,
  value: string
): Promise<void> {
  const sheets = getSheetsApi();
  const spreadsheetId = getSpreadsheetId();

  await sheets.spreadsheets.values.update({
    spreadsheetId,
    range: `${sheetName}!${column}${rowIndex}`,
    valueInputOption: "USER_ENTERED",
    requestBody: {
      values: [[value]],
    },
  });
}

/**
 * Finds the row index (1-based) of a row matching a column value.
 * Returns -1 if not found.
 */
export async function findRowIndex(
  sheetName: SheetName,
  columnHeader: string,
  value: string
): Promise<number> {
  const sheets = getSheetsApi();
  const spreadsheetId = getSpreadsheetId();

  const response = await sheets.spreadsheets.values.get({
    spreadsheetId,
    range: `${sheetName}!A:Z`,
  });

  const rows = response.data.values;
  if (!rows || rows.length < 2) return -1;

  const headers = rows[0];
  const colIndex = headers.indexOf(columnHeader);
  if (colIndex === -1) return -1;

  for (let i = 1; i < rows.length; i++) {
    if (rows[i][colIndex] === value) {
      return i + 1; // 1-based (sheet rows start at 1, +1 for header)
    }
  }

  return -1;
}

/**
 * Gets the column letter for a given header name.
 */
export async function getColumnLetter(
  sheetName: SheetName,
  columnHeader: string
): Promise<string | null> {
  const sheets = getSheetsApi();
  const spreadsheetId = getSpreadsheetId();

  const response = await sheets.spreadsheets.values.get({
    spreadsheetId,
    range: `${sheetName}!1:1`,
  });

  const headers = response.data.values?.[0];
  if (!headers) return null;

  const colIndex = headers.indexOf(columnHeader);
  if (colIndex === -1) return null;

  // Convert 0-based index to column letter (A, B, ..., Z, AA, AB, ...)
  let letter = "";
  let idx = colIndex;
  while (idx >= 0) {
    letter = String.fromCharCode((idx % 26) + 65) + letter;
    idx = Math.floor(idx / 26) - 1;
  }

  return letter;
}

// ============================================================
// Domain-specific operations
// ============================================================

// --- Eventos ---
export async function getEventos(): Promise<Evento[]> {
  return readSheet<Evento>(SHEETS.EVENTOS);
}

export async function getEventoBySlug(slug: string): Promise<Evento | null> {
  const eventos = await getEventos();
  return eventos.find((e) => e.slug === slug) || null;
}

export async function createEvento(evento: Evento): Promise<void> {
  await appendRow(SHEETS.EVENTOS, [
    evento.id_evento,
    evento.nome_evento,
    evento.slug,
    evento.pin_adm,
    evento.status,
    evento.created_at,
  ]);
}

// --- Equipes ---
export async function getEquipes(): Promise<Equipe[]> {
  return readSheet<Equipe>(SHEETS.EQUIPES);
}

export async function createEquipe(equipe: Equipe): Promise<void> {
  await appendRow(SHEETS.EQUIPES, [
    equipe.equipe_id,
    equipe.nome_equipe,
    equipe.cor_hex,
    equipe.lider_id,
    equipe.vice_id,
  ]);
}

export async function updateEquipeLider(equipeId: string, liderId: string): Promise<void> {
  const rowIndex = await findRowIndex(SHEETS.EQUIPES, "equipe_id", equipeId);
  if (rowIndex === -1) return;
  const col = await getColumnLetter(SHEETS.EQUIPES, "lider_id");
  if (col) await updateCell(SHEETS.EQUIPES, col, rowIndex, liderId);
}

export async function updateEquipeVice(equipeId: string, viceId: string): Promise<void> {
  const rowIndex = await findRowIndex(SHEETS.EQUIPES, "equipe_id", equipeId);
  if (rowIndex === -1) return;
  const col = await getColumnLetter(SHEETS.EQUIPES, "vice_id");
  if (col) await updateCell(SHEETS.EQUIPES, col, rowIndex, viceId);
}

// --- Usuarios ---
export async function getUsuarios(): Promise<Usuario[]> {
  return readSheet<Usuario>(SHEETS.USUARIOS);
}

export async function getUsuariosByEquipe(equipeId: string): Promise<Usuario[]> {
  const usuarios = await getUsuarios();
  return usuarios.filter((u) => u.equipe_id === equipeId);
}

export async function getUsuarioByEmail(email: string): Promise<Usuario | null> {
  const usuarios = await getUsuarios();
  return usuarios.find((u) => u.email === email) || null;
}

export async function getUsuarioById(id: string): Promise<Usuario | null> {
  const usuarios = await getUsuarios();
  return usuarios.find((u) => u.id_usuario === id) || null;
}

export async function createUsuario(usuario: Usuario): Promise<void> {
  await appendRow(SHEETS.USUARIOS, [
    usuario.id_usuario,
    usuario.nome,
    usuario.email,
    usuario.equipe_id,
    usuario.role,
    usuario.device_uuid,
    usuario.created_at,
  ]);
}

// --- Jogos ---
export async function getJogos(): Promise<Jogo[]> {
  return readSheet<Jogo>(SHEETS.JOGOS);
}

export async function createJogo(jogo: Jogo): Promise<void> {
  await appendRow(SHEETS.JOGOS, [
    jogo.jogo_id,
    jogo.nome_jogo,
    jogo.categoria,
    String(jogo.pts_1),
    String(jogo.pts_2),
    String(jogo.pts_3),
    jogo.status,
  ]);
}

// --- Pontuações ---
export async function getPontuacoes(): Promise<PontuacaoLog[]> {
  return readSheet<PontuacaoLog>(SHEETS.PONTUACOES_LOG);
}

export async function getPontuacoesByEquipe(equipeId: string): Promise<PontuacaoLog[]> {
  const pontuacoes = await getPontuacoes();
  return pontuacoes.filter((p) => p.equipe_id === equipeId);
}

export async function createPontuacao(pontuacao: PontuacaoLog): Promise<void> {
  await appendRow(SHEETS.PONTUACOES_LOG, [
    pontuacao.log_id,
    pontuacao.equipe_id,
    pontuacao.jogo_id,
    String(pontuacao.pontos),
    pontuacao.tipo,
    pontuacao.motivo,
    pontuacao.timestamp,
  ]);
}

// --- Votos ---
export async function getVotos(): Promise<Voto[]> {
  return readSheet<Voto>(SHEETS.VOTOS);
}

export async function getVotosByEquipe(equipeId: string): Promise<Voto[]> {
  const votos = await getVotos();
  return votos.filter((v) => v.equipe_id === equipeId);
}

export async function createVoto(voto: Voto): Promise<void> {
  await appendRow(SHEETS.VOTOS, [
    voto.voto_id,
    voto.equipe_id,
    voto.email_eleitor,
    voto.email_candidato,
    voto.timestamp,
  ]);
}

export async function hasVoted(equipeId: string, emailEleitor: string): Promise<boolean> {
  const votos = await getVotosByEquipe(equipeId);
  return votos.some((v) => v.email_eleitor === emailEleitor);
}

// --- Desafios Surpresa ---
export async function getDesafios(): Promise<DesafioSurpresa[]> {
  return readSheet<DesafioSurpresa>(SHEETS.DESAFIOS_SURPRESA);
}

export async function createDesafio(desafio: DesafioSurpresa): Promise<void> {
  await appendRow(SHEETS.DESAFIOS_SURPRESA, [
    desafio.desafio_id,
    desafio.nome,
    desafio.hash,
    String(desafio.pontos),
    desafio.resgatado_por,
    desafio.timestamp,
    desafio.status,
    desafio.data_fim,
    desafio.descricao,
  ]);
}

/**
 * Atomic claim for a surprise challenge.
 * Checks if `resgatado_por` is empty before assigning.
 * Returns true if successfully claimed, false if already claimed.
 */
export async function claimDesafio(
  desafioHash: string,
  equipeId: string
): Promise<{ success: boolean; desafio?: DesafioSurpresa }> {
  const sheets = getSheetsApi();
  const spreadsheetId = getSpreadsheetId();

  // Read all challenges
  const response = await sheets.spreadsheets.values.get({
    spreadsheetId,
    range: `${SHEETS.DESAFIOS_SURPRESA}!A:Z`,
  });

  const rows = response.data.values;
  if (!rows || rows.length < 2) {
    return { success: false };
  }

  const headers = rows[0];
  const hashCol = headers.indexOf("hash");
  const resgatadoCol = headers.indexOf("resgatado_por");
  const timestampCol = headers.indexOf("timestamp");
  const statusCol = headers.indexOf("status");

  if (hashCol === -1 || resgatadoCol === -1) {
    return { success: false };
  }

  // Find the challenge row
  for (let i = 1; i < rows.length; i++) {
    if (rows[i][hashCol] === desafioHash) {
      // Check if already claimed (atomic check)
      if (rows[i][resgatadoCol] && rows[i][resgatadoCol] !== "") {
        return { success: false };
      }

      // Check if desafio is still active
      if (statusCol !== -1 && rows[i][statusCol] === "finalizado") {
        return { success: false };
      }

      // Claim it - write equipe_id and timestamp
      const resgatadoColLetter = String.fromCharCode(65 + resgatadoCol);
      const timestampColLetter = String.fromCharCode(65 + timestampCol);
      const rowNum = i + 1;

      await sheets.spreadsheets.values.batchUpdate({
        spreadsheetId,
        requestBody: {
          valueInputOption: "USER_ENTERED",
          data: [
            {
              range: `${SHEETS.DESAFIOS_SURPRESA}!${resgatadoColLetter}${rowNum}`,
              values: [[equipeId]],
            },
            {
              range: `${SHEETS.DESAFIOS_SURPRESA}!${timestampColLetter}${rowNum}`,
              values: [[new Date().toISOString()]],
            },
          ],
        },
      });

      // Build the desafio object
      const desafio: DesafioSurpresa = {
        desafio_id: rows[i][headers.indexOf("desafio_id")] || "",
        nome: rows[i][headers.indexOf("nome")] || "",
        descricao: rows[i][headers.indexOf("descricao")] || "",
        hash: rows[i][hashCol],
        pontos: Number(rows[i][headers.indexOf("pontos")] || 0),
        status: rows[i][headers.indexOf("status")] || "ativo",
        data_fim: rows[i][headers.indexOf("data_fim")] || "",
        resgatado_por: equipeId,
        timestamp: new Date().toISOString(),
      };

      return { success: true, desafio };
    }
  }

  return { success: false };
}

// --- Ranking calculation ---
export async function calcularRanking() {
  const equipes = await getEquipes();
  const pontuacoes = await getPontuacoes();

  // Sum points per team
  const totals: Record<string, number> = {};
  for (const equipe of equipes) {
    totals[equipe.equipe_id] = 0;
  }
  for (const p of pontuacoes) {
    if (totals[p.equipe_id] !== undefined) {
      totals[p.equipe_id] += Number(p.pontos) || 0;
    }
  }

  // Sort by points descending
  const ranking = equipes
    .map((equipe) => ({
      equipe_id: equipe.equipe_id,
      nome_equipe: equipe.nome_equipe,
      cor_hex: equipe.cor_hex,
      pontos_total: totals[equipe.equipe_id] || 0,
      posicao: 0,
    }))
    .sort((a, b) => b.pontos_total - a.pontos_total);

  // Assign positions
  ranking.forEach((item, index) => {
    item.posicao = index + 1;
  });

  return ranking;
}

// --- Setup helpers ---

/**
 * Initializes the spreadsheet headers for all tabs.
 * Should be called once during setup.
 */
export async function initializeSheetHeaders(): Promise<void> {
  const sheets = getSheetsApi();
  const spreadsheetId = getSpreadsheetId();

  const headersMap: Record<SheetName, string[]> = {
    [SHEETS.EVENTOS]: ["id_evento", "nome_evento", "slug", "pin_adm", "status", "created_at"],
    [SHEETS.EQUIPES]: ["equipe_id", "nome_equipe", "cor_hex", "lider_id", "vice_id"],
    [SHEETS.USUARIOS]: ["id_usuario", "nome", "email", "equipe_id", "role", "device_uuid", "created_at"],
    [SHEETS.JOGOS]: ["jogo_id", "nome_jogo", "categoria", "pts_1", "pts_2", "pts_3", "status"],
    [SHEETS.PONTUACOES_LOG]: ["log_id", "equipe_id", "jogo_id", "pontos", "tipo", "motivo", "timestamp"],
    [SHEETS.VOTOS]: ["voto_id", "equipe_id", "email_eleitor", "email_candidato", "timestamp"],
    [SHEETS.DESAFIOS_SURPRESA]: ["desafio_id", "nome", "hash", "pontos", "resgatado_por", "timestamp", "status", "data_fim", "descricao"],
  };

  const data = Object.entries(headersMap).map(([sheetName, headers]) => ({
    range: `${sheetName}!A1`,
    values: [headers],
  }));

  await sheets.spreadsheets.values.batchUpdate({
    spreadsheetId,
    requestBody: {
      valueInputOption: "RAW",
      data,
    },
  });
}
