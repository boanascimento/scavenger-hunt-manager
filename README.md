# Gincana de Acampamento

Plataforma mobile-first para gestão de gincanas em acampamentos. Desenvolvida como PWA (Progressive Web App), funciona mesmo em ambientes com conectividade instável.

## Foco do Projeto

Este sistema resolve o problema de organizar e gerenciar gincanas em eventos de acampamento, onde o acesso à internet é limitado e os participantes usam seus próprios celulares. O foco principal é:

- **Operação offline-first** — cache multi-camada (ISR no servidor + SWR no cliente) para funcionar com sinal fraco
- **Experiência mobile nativa** — navegação por bottom bar, modo escuro, feedback tátil via Vibration API
- **Gestão de equipes em tempo real** — pontuação, ranking, votação interna de liderança e desafios surpresa via QR Code
- **Simplicidade de infraestrutura** — usa Google Sheets como banco de dados, sem necessidade de servidor dedicado
- **Segurança leve sem senhas** — autenticação por token HMAC-SHA256 vinculado ao dispositivo

## Funcionalidades

- Cadastro de participantes por link de convite do evento
- Dashboard personalizado por equipe (cores, saldo de pontos, mural)
- Sistema de votação interna para liderança com critérios de desempate
- Desafios surpresa com QR Code e trava de concorrência atômica
- Painel administrativo com wizard de setup em 3 passos
- Modo telão para projeção do ranking em tempo real
- Sistema de perfis (Membro, Vice-Líder, Líder, ADM) com permissões granulares

## Stack Tecnológica

- **Framework:** Next.js 14+ (App Router) com TypeScript
- **Estilização:** Tailwind CSS + Lucide Icons
- **Persistência:** Google Sheets API v4 (Service Account JWT)
- **Cache:** ISR (revalidação a cada 10min) + SWR (client-side)
- **PWA:** Manifest, Service Worker, ícones adaptativos

## Primeiros Passos

```bash
# Instalar dependências
npm install

# Configurar variáveis de ambiente
cp .env.example .env

# Rodar em desenvolvimento
npm run dev
```

Acesse [http://localhost:3000](http://localhost:3000) no navegador.

## Estrutura de Dados

O banco de dados é composto por abas no Google Sheets:

| Aba | Conteúdo |
| --- | --- |
| Eventos | Dados do evento (nome, slug, PIN, status) |
| Equipes | Equipes com cores, líder e vice |
| Usuarios | Participantes com role e device_uuid |
| Jogos | Jogos/atividades com categorias e pontuações |
| Pontuacoes_Log | Histórico de pontuações por equipe |
| Votos | Registro de votação interna |
| Desafios_Surpresa | Desafios QR com hash e controle de resgate |

## Licenca

Projeto privado.
