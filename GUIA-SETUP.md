# 🔧 Guia Completo de Setup - FomeFeed

## Pré-requisitos

1. Conta no [Supabase](https://supabase.com) (gratuita)
2. Conta no [Stripe](https://stripe.com) (para pagamentos)
3. Conta no [Lovable](https://lovable.dev) OU [Firebase Studio](https://studio.firebase.google.com)

---

## Passo 1: Configurar Supabase

### 1.1 Criar projeto
1. Acesse supabase.com → "New Project"
2. Nome: `fomefeed`
3. Região: South America (São Paulo)
4. Guarde a senha do banco de dados

### 1.2 Executar migration
1. Vá em **SQL Editor** no painel do Supabase
2. Cole o conteúdo do arquivo `supabase/migrations/001_initial_schema.sql`
3. Clique em **Run**
4. Isso criará todas as tabelas, políticas de segurança e triggers

### 1.3 Configurar Storage (Buckets)
1. Vá em **Storage** no painel
2. Crie os seguintes buckets:
   - `avatars` (público)
   - `logos` (público)
   - `covers` (público)
   - `posts` (público)
   - `stories` (público)
   - `chat-media` (autenticado)
   - `menu-images` (público)

### 1.4 Configurar Auth
1. Vá em **Authentication** → **Providers**
2. Ative **Email** (já ativo por padrão)
3. (Opcional) Ative **Google** OAuth
   - Crie credenciais no Google Cloud Console
   - Adicione Client ID e Secret

### 1.5 Copiar credenciais
1. Vá em **Project Settings** → **API**
2. Copie:
   - `Project URL` → será `VITE_SUPABASE_URL`
   - `anon public` key → será `VITE_SUPABASE_ANON_KEY`

### 1.6 Deploy Edge Functions
```bash
# Instale o Supabase CLI
npm install -g supabase

# Login
supabase login

# Link ao projeto
supabase link --project-ref SEU_PROJECT_REF

# Deploy functions
supabase functions deploy create-order
supabase functions deploy purchase-credits
supabase functions deploy create-promotion
```

---

## Passo 2A: Deploy no Lovable

1. Acesse [lovable.dev](https://lovable.dev)
2. Crie novo projeto → "Import from GitHub" ou "Blank Project"
3. Se blank:
   - Peça ao Lovable para criar um projeto React + TypeScript + Tailwind
   - Cole os arquivos da pasta `projeto-lovable/` um a um
   - Ou descreva a estrutura e peça para recriar
4. Configure variáveis de ambiente:
   - No painel do Lovable, vá em Settings → Environment Variables
   - Adicione:
     ```
     VITE_SUPABASE_URL=https://seu-projeto.supabase.co
     VITE_SUPABASE_ANON_KEY=sua-chave-anon
     VITE_STRIPE_PUBLIC_KEY=pk_test_sua-chave
     ```
5. O Lovable fará build e deploy automaticamente

### Dica para Lovable:
Você pode colar este prompt no Lovable:
```
Crie um app React com TypeScript, Tailwind CSS, Supabase, 
React Router e Framer Motion. A estrutura de arquivos segue 
a pasta src/ que enviarei. O tema é escuro com cores laranja 
(#FF6B2B). Fonte display: Clash Display, body: Satoshi.
```

---

## Passo 2B: Deploy no Firebase Studio (Antigravity)

1. Acesse [studio.firebase.google.com](https://studio.firebase.google.com)
2. Clique em "New Workspace" → "Import from GitHub" ou "Blank"
3. Se importar: faça upload dos arquivos de `projeto-antigravity/`
4. O arquivo `.idx/dev.nix` configura o ambiente automaticamente
5. O Firebase Studio vai instalar dependências e iniciar o servidor
6. Configure variáveis de ambiente:
   - Crie arquivo `.env` na raiz com:
     ```
     VITE_SUPABASE_URL=https://seu-projeto.supabase.co
     VITE_SUPABASE_ANON_KEY=sua-chave-anon
     ```
7. Execute `npm run dev` para rodar localmente
8. Use a preview integrada do Firebase Studio para ver o app

---

## Passo 3: Criar conta Admin

Após o deploy, você precisa criar seu usuário admin:

### Via SQL (recomendado):
```sql
-- No SQL Editor do Supabase, após criar sua conta pelo app:
UPDATE profiles 
SET role = 'admin' 
WHERE email = 'seu-email@exemplo.com';
```

### Ou via interface:
1. Acesse o app → Aba "Admin" → Criar conta
2. Depois no Supabase, mude o role para 'admin' via SQL acima

---

## Passo 4: Criar primeiro Parceiro (teste)

1. Acesse o app → Aba "Parceiro" → Criar conta
2. Preencha os dados do comércio
3. No painel Admin, aprove o parceiro
4. O parceiro pode agora criar publicações

---

## Segurança Implementada

✅ Row Level Security (RLS) em TODAS as tabelas
✅ Autenticação PKCE flow (mais seguro que implicit)
✅ Sanitização de inputs contra XSS (DOMPurify)
✅ Validação server-side nas Edge Functions
✅ Rate limiting no client
✅ Content Security Policy headers
✅ Verificação de preços server-side nos pedidos
✅ CORS configurado nas Edge Functions
✅ Triggers para contagem segura (likes, comments, followers)
✅ Constraints de tamanho em todos os campos de texto
✅ Validação de tipos de arquivo para upload
✅ Passwords com requisitos de complexidade

---

## Estrutura de Arquivos

```
projeto-lovable/  (ou projeto-antigravity/)
├── src/
│   ├── App.tsx                    # Rotas e layout principal
│   ├── main.tsx                   # Entry point
│   ├── index.css                  # Estilos globais + Tailwind
│   ├── components/
│   │   └── common/
│   │       └── RouteGuard.tsx     # Proteção de rotas por role
│   ├── contexts/
│   │   └── AuthContext.tsx        # Contexto de autenticação
│   ├── hooks/
│   │   └── useData.ts            # Hooks para feed, stories, orders, chat
│   ├── pages/
│   │   ├── auth/
│   │   │   └── LoginPage.tsx      # Login com 3 abas (Cliente/Parceiro/Admin)
│   │   ├── feed/
│   │   │   └── FeedPage.tsx       # Feed estilo TikTok
│   │   ├── partner/
│   │   │   ├── PartnerDashboard.tsx
│   │   │   └── PartnerDashboardTabs.tsx  # Dashboard completo do parceiro
│   │   └── admin/
│   │       └── AdminDashboard.tsx # Painel administrativo
│   ├── services/
│   │   └── supabase.ts           # Cliente Supabase configurado
│   ├── types/
│   │   └── index.ts              # Tipos TypeScript completos
│   └── utils/
│       └── security.ts           # Sanitização, validação, rate limiting
├── supabase/
│   ├── migrations/
│   │   └── 001_initial_schema.sql # Schema completo do banco
│   └── functions/
│       ├── create-order/          # Edge Function de pedidos
│       ├── purchase-credits/      # Edge Function de compra de créditos
│       └── create-promotion/      # Edge Function de impulsionamento
├── package.json
├── tailwind.config.js
├── vite.config.ts
├── tsconfig.json
└── .env.example
```
