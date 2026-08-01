// ============================================================
// Tipos e interfaces da Plataforma de Gincana de Acampamento
// Espelham a estrutura das abas do Google Sheets
// ============================================================

// --- Enums e constantes ---

export const ROLES = {
  MEMBRO: "ROLE_MEMBRO",
  VICE: "ROLE_VICE",
  LIDER: "ROLE_LIDER",
  ADM: "ROLE_ADM",
} as const;

export type Role = (typeof ROLES)[keyof typeof ROLES];

export const EVENT_STATUS = {
  ATIVO: "ativo",
  ENCERRADO: "encerrado",
  PAUSADO: "pausado",
} as const;

export type EventStatus = (typeof EVENT_STATUS)[keyof typeof EVENT_STATUS];

export const GAME_STATUS = {
  PENDENTE: "pendente",
  EM_ANDAMENTO: "em_andamento",
  FINALIZADO: "finalizado",
} as const;

export type GameStatus = (typeof GAME_STATUS)[keyof typeof GAME_STATUS];

export const SCORE_TYPE = {
  JOGO: "jogo",
  DESAFIO: "desafio",
  BONUS: "bonus",
  PENALIDADE: "penalidade",
} as const;

export type ScoreType = (typeof SCORE_TYPE)[keyof typeof SCORE_TYPE];

// --- Entidades principais (abas do Google Sheets) ---

/** Aba: Eventos */
export interface Evento {
  id_evento: string;
  nome_evento: string;
  slug: string;
  pin_adm: string;
  status: EventStatus;
  created_at: string;
}

/** Aba: Equipes */
export interface Equipe {
  equipe_id: string;
  nome_equipe: string;
  cor_hex: string;
  lider_id: string;
  vice_id: string;
}

/** Aba: Usuarios */
export interface Usuario {
  id_usuario: string;
  nome: string;
  email: string;
  equipe_id: string;
  role: Role;
  device_uuid: string;
  created_at: string;
}

/** Aba: Jogos */
export interface Jogo {
  jogo_id: string;
  nome_jogo: string;
  categoria: string;
  pts_1: number;
  pts_2: number;
  pts_3: number;
  status: GameStatus;
}

/** Aba: Pontuacoes_Log */
export interface PontuacaoLog {
  log_id: string;
  equipe_id: string;
  jogo_id: string;
  pontos: number;
  tipo: ScoreType;
  motivo: string;
  timestamp: string;
}

/** Aba: Votos */
export interface Voto {
  voto_id: string;
  equipe_id: string;
  email_eleitor: string;
  email_candidato: string;
  timestamp: string;
}

/** Aba: Desafios_Surpresa */
export interface DesafioSurpresa {
  desafio_id: string;
  nome: string;
  descricao: string;
  hash: string;
  pontos: number;
  status: string; // "ativo" | "finalizado"
  data_fim: string; // ISO datetime
  resgatado_por: string;
  timestamp: string;
}

// --- Tipos auxiliares ---

/** Token de autenticação HMAC decodificado */
export interface AuthToken {
  user_id: string;
  equipe_id: string;
  role: Role;
  device_uuid: string;
  iat: number;
  exp: number;
}

/** Payload para criação de token */
export interface TokenPayload {
  user_id: string;
  equipe_id: string;
  role: Role;
  device_uuid: string;
}

/** Resposta padrão da API */
export interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
}

/** Dados do ranking por equipe */
export interface RankingEquipe {
  equipe_id: string;
  nome_equipe: string;
  cor_hex: string;
  pontos_total: number;
  posicao: number;
}

/** Configuração do wizard de setup */
export interface SetupConfig {
  evento: Pick<Evento, "nome_evento" | "slug" | "pin_adm">;
  equipes: Pick<Equipe, "nome_equipe" | "cor_hex">[];
}

/** Resultado de votação */
export interface ResultadoVotacao {
  email_candidato: string;
  nome_candidato: string;
  votos: number;
}
