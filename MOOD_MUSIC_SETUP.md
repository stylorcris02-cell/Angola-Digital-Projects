# 🎵 Mood Music Journal - Setup Completo

## ✨ Funcionalidades

✅ Login com Email/Senha e Google
✅ Diário pessoal com filtros
✅ Explorar comunidade
✅ Criar e gerenciar grupos
✅ Chat em tempo real
✅ Seguir utilizadores
✅ Upload de fotos (avatares)
✅ Tema escuro responsivo

## 🛠️ Setup Rápido

### 1. Configurar Firebase

1. Vá para [Firebase Console](https://console.firebase.google.com/)
2. Crie um novo projeto "mood-music-journal"
3. Adicione um app Web
4. Copie a configuração

### 2. Ativar Serviços

**Authentication:**
- Ative Email/Password
- Ative Google Sign-in

**Firestore:**
- Criar base de dados
- Copiar regras de `firestore-rules.txt`

**Storage:**
- Criar bucket
- Copiar regras de `storage-rules.txt`

### 3. Configurar Aplicação

Abra `mood-music-journal/firebase.js` e substitua:

```javascript
const firebaseConfig = {
    apiKey: "SUA_API_KEY",
    authDomain: "seu-projeto.firebaseapp.com",
    projectId: "seu-projeto",
    storageBucket: "seu-projeto.appspot.com",
    messagingSenderId: "seu-messaging-id",
    appId: "seu-app-id"
};
```

### 4. Executar Localmente

```bash
python -m http.server 8000
# ou
npx http-server
```

Abra: `http://localhost:8000/mood-music-journal.html`

### 5. Deploy

```bash
firebase deploy
```

## 📁 Ficheiros

- `mood-music-journal.html` - Página principal
- `mood-music-journal/style.css` - Estilos
- `mood-music-journal/firebase.js` - Config Firebase
- `mood-music-journal/auth.js` - Autenticação
- `mood-music-journal/profile.js` - Perfis
- `mood-music-journal/app.js` - Lógica principal

## 🎨 Design

- Fundo: #0f0f0f
- Cards: #1e1e1e  
- Destaque: #6b9bff (azul)
- Tema: Escuro
- Responsivo: Sim

## 🔒 Segurança

✅ Autenticação obrigatória
✅ Controle de acesso por UID
✅ Uploads limitados a 2MB
✅ Validação de tipos

## 📱 Compatibilidade

✅ Desktop
✅ Tablet
✅ Mobile

Versão: 1.0.0