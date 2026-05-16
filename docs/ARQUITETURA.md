# Arquitetura - Divulga Angola

## 📊 Diagrama de Componentes

```
┌─────────────────────────────────────────────────────┐
│                    Cliente (PWA)                     │
│              Next.js + Tailwind CSS                  │
└────────────────────┬────────────────────────────────┘
                     │
                     ▼
┌─────────────────────────────────────────────────────┐
│           API REST (Next.js API Routes)              │
│   - /api/auth                                        │
│   - /api/press-releases                              │
│   - /api/contacts                                    │
│   - /api/send                                        │
└────────────────────┬────────────────────────────────┘
                     │
        ┌────────────┼────────────┐
        ▼            ▼            ▼
   ┌────────┐  ┌────────┐  ┌──────────┐
   │Supabase│  │SendGrid│  │WhatsApp  │
   │ (DB)   │  │(Email) │  │Cloud API │
   └────────┘  └────────┘  └──────────┘
```

## 🗄️ Schema do Banco de Dados

### Tabela: `users`
```sql
CREATE TABLE users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email VARCHAR UNIQUE NOT NULL,
  nome VARCHAR NOT NULL,
  empresa VARCHAR,
  plan VARCHAR DEFAULT 'free' -- free, pro
  criado_em TIMESTAMP DEFAULT NOW(),
  atualizado_em TIMESTAMP DEFAULT NOW()
);
```

### Tabela: `press_releases`
```sql
CREATE TABLE press_releases (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id),
  titulo VARCHAR NOT NULL,
  conteudo TEXT NOT NULL,
  foto_url VARCHAR,
  status VARCHAR DEFAULT 'rascunho' -- rascunho, publicado, enviado
  criado_em TIMESTAMP DEFAULT NOW(),
  atualizado_em TIMESTAMP DEFAULT NOW()
);
```

### Tabela: `jornalistas`
```sql
CREATE TABLE jornalistas (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  nome VARCHAR NOT NULL,
  email VARCHAR NOT NULL,
  telefone VARCHAR,
  categoria VARCHAR -- Política, Economia, Cultura, etc.
  veiculo VARCHAR,
  ativo BOOLEAN DEFAULT TRUE,
  criado_em TIMESTAMP DEFAULT NOW()
);
```

### Tabela: `envios`
```sql
CREATE TABLE envios (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id),
  press_release_id UUID REFERENCES press_releases(id),
  jornalista_id UUID REFERENCES jornalistas(id),
  tipo VARCHAR -- email, whatsapp
  status VARCHAR DEFAULT 'pendente' -- pendente, enviado, erro
  enviado_em TIMESTAMP,
  criado_em TIMESTAMP DEFAULT NOW()
);
```

---

## 🔐 Autenticação

- **Supabase Auth** com email/senha
- JWT tokens armazenados no browser
- Refresh token automático

## 📱 PWA Configuration

- Manifesto em `public/manifest.json`
- Service Worker em `public/service-worker.js`
- Instável no iOS (Safari) e Android

## 🌐 Integrações Externas

### SendGrid (Email)
- API Key armazenada em `.env.local`
- Template de email customizado

### WhatsApp Cloud API
- Webhook para receber mensagens
- Envio via API REST

---

## 🚀 Fluxo de Negócio

```
1. Assessor faz Login
2. Clica em "Novo Press-Release"
3. Preenche: Título, Texto, Foto
4. Sistema formata no padrão ANGOP
5. Assessor seleciona jornalistas (por categoria ou manual)
6. Clica em "Enviar"
7. Sistema dispara por email + WhatsApp
8. Histórico atualizado no dashboard
```

---

## ⚙️ Variáveis de Ambiente

```env
# Supabase
NEXT_PUBLIC_SUPABASE_URL=https://xxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=xxx

# SendGrid
SENDGRID_API_KEY=xxx

# WhatsApp
WHATSAPP_BUSINESS_ACCOUNT_ID=xxx
WHATSAPP_API_KEY=xxx

# App
NEXT_PUBLIC_APP_URL=https://divulga-angola.com
NODE_ENV=production
```

---

## 📚 Referências

- [Next.js Docs](https://nextjs.org/docs)
- [Supabase Docs](https://supabase.com/docs)
- [SendGrid API](https://docs.sendgrid.com/api-reference)
- [WhatsApp Cloud API](https://developers.facebook.com/docs/whatsapp/cloud-api)
