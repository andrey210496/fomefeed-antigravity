# 🍔 FOMEFEED - Sistema de Divulgação de Comércios Alimentícios

## Sugestões de Nomes para o Sistema

| Nome | Conceito |
|------|----------|
| **FomeFeed** | Feed de fome - rolagem infinita de comida |
| **BiteFeed** | "Mordida" + Feed - internacional e moderno |
| **Garfada** | Garfo + rolada - 100% brasileiro |
| **Saborah** | Sabor + hora - hora do sabor |
| **GuloseIA** | Guloseima + IA - tecnologia e comida |
| **PratoScroll** | Prato + scroll - direto ao ponto |
| **Degusta** | Ato de degustar - elegante |
| **MordidaApp** | Simples e memorável |

> **Recomendação:** "FomeFeed" ou "BiteFeed" por serem memoráveis, curtos e comunicarem a proposta.

---

## Arquitetura do Sistema

### Stack Tecnológica
- **Frontend:** React 18 + TypeScript + Tailwind CSS + Framer Motion
- **Backend:** Supabase (Auth, Database, Storage, Edge Functions, Realtime)
- **Pagamentos:** Stripe (para monetização dos impulsionamentos)
- **Notificações:** Supabase Realtime + Web Push API

### Funcionalidades Implementadas

#### 👤 Autenticação & Segurança
- Login/Registro com email + senha
- Autenticação social (Google, Apple)
- Row Level Security (RLS) em TODAS as tabelas
- Rate limiting nas Edge Functions
- Sanitização de inputs contra XSS/SQL Injection
- CSRF protection
- Helmet headers de segurança

#### 📱 Feed (Estilo TikTok)
- Scroll vertical infinito com vídeos/fotos de comida
- Swipe horizontal para ver Stories do comércio
- Like, comentário, compartilhamento
- Algoritmo de relevância (baseado em localização, interesses, engajamento)
- Reprodução automática de vídeo

#### 🏪 Perfil do Comércio Parceiro
- Dashboard com métricas (visualizações, pedidos, engajamento)
- Criação de publicações (vídeo, foto, carrossel)
- Criação de Stories (24h de duração)
- Gestão de cardápio
- Recebimento e gestão de pedidos
- Chat com clientes
- Impulsionamento de publicações (sistema de ads)

#### 👑 Painel Super Admin
- Gestão de comércios parceiros
- Aprovação de conteúdo
- Relatórios financeiros
- Configuração de preços de impulsionamento
- Gestão de colaboradores
- Analytics gerais da plataforma

#### 💰 Monetização
- Sistema de créditos para impulsionamento
- Diferentes pacotes (Bronze, Prata, Ouro)
- Métricas de alcance e conversão
- Relatórios de ROI para parceiros

---

## Como Executar

### Projeto Lovable
1. Acesse [lovable.dev](https://lovable.dev)
2. Crie um novo projeto
3. Copie os arquivos da pasta `projeto-lovable/`
4. Configure as variáveis de ambiente do Supabase
5. Deploy automático

### Projeto Antigravity (Firebase Studio)
1. Acesse [Firebase Studio](https://studio.firebase.google.com)
2. Crie um novo projeto
3. Copie os arquivos da pasta `projeto-antigravity/`
4. Configure Firebase/Supabase
5. Deploy

---

## Variáveis de Ambiente Necessárias

```env
VITE_SUPABASE_URL=sua_url_supabase
VITE_SUPABASE_ANON_KEY=sua_chave_anon
VITE_STRIPE_PUBLIC_KEY=sua_chave_stripe
```
