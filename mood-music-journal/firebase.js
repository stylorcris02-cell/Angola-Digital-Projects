/* Firebase Configuração - SDK v9 Modular
   INSTRUÇÕES:
   1. Vá para https://console.firebase.google.com/
   2. Crie um novo projeto
   3. Adicione um app Web
   4. Copie a configuração e substitua abaixo
*/

import { initializeApp } from "https://www.gstatic.com/firebasejs/10.7.0/firebase-app.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/10.7.0/firebase-auth.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/10.7.0/firebase-firestore.js";
import { getStorage } from "https://www.gstatic.com/firebasejs/10.7.0/firebase-storage.js";

// ✅ SUBSTITUA COM SUA CONFIGURAÇÃO FIREBASE
const firebaseConfig = {
    apiKey: "AIzaSyDxxxxxxxxxxxxxxxxxxxxxxxxxx",
    authDomain: "seu-projeto.firebaseapp.com",
    projectId: "seu-projeto",
    storageBucket: "seu-projeto.appspot.com",
    messagingSenderId: "123456789",
    appId: "1:123456789:web:xxxxxxxxxxxxx"
};

// Inicializar Firebase
export const app = initializeApp(firebaseConfig);

// Obter referências dos serviços
export const auth = getAuth(app);
export const db = getFirestore(app);
export const storage = getStorage(app);

console.log('✅ Firebase inicializado com sucesso!');