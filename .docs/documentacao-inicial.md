# Especificação Técnica Final Unificada: Plataforma de Gincana de Acampamento (v2.1)

Esta documentação consolida as diretrizes de design, arquitetura, segurança e fluxos de negócio para a plataforma mobile-first de gestão de gincanas.

## 1. Visão Geral e Filosofia Mobile-First
O sistema é um **PWA (Progressive Web App)** projetado para operar em ambientes de acampamento com conectividade instável.

*   **UI/UX Mobile:**
    *   **Áreas de Toque:** Mínimo de **48px** para todos os elementos interativos.
    *   **Navegação:** Menu fixo no rodapé (Bottom Navigation).
    *   **Modo Escuro Forçado:** Para economia de bateria em eventos noturnos.
    *   **Vibration API:** Feedback tátil (vibração) ao escanear QR Codes com sucesso.
    *   **Status Offline:** Banner indicativo quando o sinal de internet é perdido, exibindo dados do cache local.

## 2. Arquitetura Tecnológica
*   **Framework:** Next.js 14+ (App Router) com TypeScript.
*   **Estilização:** Tailwind CSS e Lucide Icons.
*   **Persistência:** Google Sheets API v4 (via Service Account JWT).
*   **Estratégia de Cache (Multi-tier):**
    1.  **Server Cache (ISR):** Revalidação automática a cada 10 minutos (600s) para respeitar cotas da API.
    2.  **Client Cache (SWR):** Armazenamento em memória local para navegação instantânea e suporte offline básico.
    3.  **Invalidação On-Demand:** Botão de override para o ADM forçar a sincronização via `revalidateTag`.

## 3. Segurança e Antifraude
Diferente de sistemas tradicionais, a plataforma usa autenticação leve sem senhas, focada em segurança de dispositivo.

*   **Token HMAC-SHA256:** Gerado no backend associando o `user_id` ao `device_uuid` do navegador.
*   **Assinatura de Payload:** O token JSON contém o ID do usuário, equipe, papel (role) e uma assinatura única para evitar adulteração.
*   **PIN Mestre:** Acesso às áreas administrativas (`/admin`) exige um PIN definido no setup inicial.

## 4. Matriz de Perfis e Permissões
| Perfil | Permissão | Visibilidade e Ações |
| :--- | :--- | :--- |
| **Membro** | `ROLE_MEMBRO` | Dashboard da equipe, saldo, mural e votação interna. Proibido ver ranking geral. |
| **Vice-Líder** | `ROLE_VICE` | Ações de Membro + Leitor de QR Code para desafios surpresa. |
| **Líder** | `ROLE_LIDER` | Ações de Vice-Líder + Mural de avisos exclusivos do ADM e indicadores de presença. |
| **ADM** | `ROLE_ADM` | Acesso irrestrito, gerenciamento de pontos, criação de desafios, setup de equipes e modo telão. |

## 5. Mapeamento de Rotas (Next.js App Router)
*   `/`: Landing page com verificação de token local.
*   `/evento/[slug]`: Entrada via link do evento com botão de cadastro.
*   `/cadastro`: Formulário com seleção de equipe dinâmica baseada no setup.
*   `/dashboard`: Hub principal com cores personalizadas da equipe.
*   `/votacao`: Interface de eleição interna (validada por data/hora).
*   `/desafio/escanear`: Interface de câmera para leitura de QR Codes.
*   `/admin/setup`: Wizard de onboarding em 3 passos para o ADM.
*   `/admin`: Painel de controle, ranking geral e lançamentos.
*   `/telao`: Visão otimizada para projetores (Ranking em Tempo Real).

## 6. Fluxos de Negócio Core
### 6.1 Módulo de Onboarding (Wizard ADM)
1.  **Dados do Evento:** Nome, slug da URL e definição do PIN Mestre.
2.  **Gerenciador de Grupos:** Inserção dinâmica de equipes e suas cores hexadecimais.
3.  **Geração de Convite:** Criação do link público para distribuição aos membros.

### 6.2 Sistema de Votação e Desempate
*   Membros votam apenas em candidatos da sua própria equipe.
*   **Critério de Desempate:** Caso haja empate, o sistema prioriza o usuário com o `created_at` mais antigo (tempo de cadastro) ou permite decisão manual do ADM.

### 6.3 Desafios QR Code e Trava de Concorrência
*   O ADM gera desafios com um `hash(desafio_id + secret)`.
*   **Trava Atômica:** A API verifica se a célula `resgatado_por` no Google Sheets está vazia antes de atribuir os pontos. Se duas equipes escanearem ao mesmo tempo, apenas a primeira escrita é aceita.

## 7. Estrutura do Google Sheets
O banco de dados é composto por abas estruturadas para performance:

*   **Eventos:** `id_evento, nome_evento, slug, pin_adm, status, created_at`.
*   **Equipes:** `equipe_id, nome_equipe, cor_hex, lider_id, vice_id`.
*   **Usuarios:** `id_usuario, nome, email, equipe_id, role, device_uuid, created_at`.
*   **Jogos:** `jogo_id, nome_jogo, categoria, pts_1, pts_2, pts_3, status`.
*   **Pontuacoes_Log:** `log_id, equipe_id, jogo_id, pontos, tipo, motivo, timestamp`.
*   **Votos:** `voto_id, equipe_id, email_eleitor, email_candidato, timestamp`.
*   **Desafios_Surpresa:** `desafio_id, nome, hash, pontos, resgatado_por, timestamp`.

---