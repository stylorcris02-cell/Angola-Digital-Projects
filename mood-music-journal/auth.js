/* Autenticação - Login, Registro e Google Auth */

import { createUserWithEmailAndPassword, signInWithEmailAndPassword, signInWithPopup, GoogleAuthProvider, updateProfile, signOut, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.7.0/firebase-auth.js";
import { auth, db } from "./firebase.js";
import { collection, setDoc, doc, getDoc } from "https://www.gstatic.com/firebasejs/10.7.0/firebase-firestore.js";

const loginForm = document.getElementById('loginForm');
const registerForm = document.getElementById('registerForm');
const googleLoginBtn = document.getElementById('googleLoginBtn');
const logoutBtn = document.getElementById('logoutBtn');

// LOGIN COM EMAIL E SENHA
loginForm?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const email = document.getElementById('loginEmail').value.trim();
    const password = document.getElementById('loginPassword').value;
    
    if (!email || !password) {
        showToast('Por favor, preencha todos os campos', 'error');
        return;
    }
    
    if (password.length < 6) {
        showToast('Palavra-passe deve ter pelo menos 6 caracteres', 'error');
        return;
    }
    
    showLoading(true);
    try {
        await signInWithEmailAndPassword(auth, email, password);
        showToast('Bem-vindo de volta!', 'success');
        loginForm.reset();
    } catch (error) {
        if (error.code === 'auth/user-not-found') {
            showToast('Email não registado', 'error');
        } else if (error.code === 'auth/wrong-password') {
            showToast('Palavra-passe incorreta', 'error');
        } else {
            showToast('Erro ao fazer login', 'error');
        }
    } finally {
        showLoading(false);
    }
});

// REGISTO COM EMAIL E SENHA
registerForm?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const displayName = document.getElementById('registerName').value.trim();
    const email = document.getElementById('registerEmail').value.trim();
    const password = document.getElementById('registerPassword').value;
    const confirmPassword = document.getElementById('registerConfirmPassword').value;
    
    if (!displayName || !email || !password || !confirmPassword) {
        showToast('Por favor, preencha todos os campos', 'error');
        return;
    }
    
    if (password !== confirmPassword) {
        showToast('As palavras-passe não coincidem', 'error');
        return;
    }
    
    showLoading(true);
    try {
        const userCredential = await createUserWithEmailAndPassword(auth, email, password);
        const user = userCredential.user;
        
        await updateProfile(user, { displayName: displayName });
        
        await setDoc(doc(db, 'users', user.uid), {
            userId: user.uid,
            displayName: displayName,
            email: email,
            photoURL: null,
            bio: '',
            createdAt: new Date(),
            followers: [],
            following: [],
            isPublic: true
        });
        
        showToast('Conta criada com sucesso!', 'success');
        registerForm.reset();
        switchToLogin();
    } catch (error) {
        if (error.code === 'auth/email-already-in-use') {
            showToast('Este email já está registado', 'error');
        } else {
            showToast('Erro ao registar', 'error');
        }
    } finally {
        showLoading(false);
    }
});

// LOGIN COM GOOGLE
googleLoginBtn?.addEventListener('click', async () => {
    const provider = new GoogleAuthProvider();
    showLoading(true);
    try {
        const result = await signInWithPopup(auth, provider);
        const user = result.user;
        const userDoc = await getDoc(doc(db, 'users', user.uid));
        
        if (!userDoc.exists()) {
            await setDoc(doc(db, 'users', user.uid), {
                userId: user.uid,
                displayName: user.displayName || 'Utilizador',
                email: user.email,
                photoURL: user.photoURL || null,
                bio: '',
                createdAt: new Date(),
                followers: [],
                following: [],
                isPublic: true
            });
        }
        showToast('Bem-vindo!', 'success');
    } catch (error) {
        if (error.code !== 'auth/popup-closed-by-user') {
            showToast('Erro ao fazer login com Google', 'error');
        }
    } finally {
        showLoading(false);
    }
});

// LOGOUT
logoutBtn?.addEventListener('click', async () => {
    showLoading(true);
    try {
        await signOut(auth);
        showToast('Saiu com sucesso', 'success');
    } catch (error) {
        showToast('Erro ao fazer logout', 'error');
    } finally {
        showLoading(false);
    }
});

// MONITORAR ESTADO DE AUTENTICAÇÃO
onAuthStateChanged(auth, (user) => {
    const authContainer = document.getElementById('authContainer');
    const mainApp = document.getElementById('mainApp');
    
    if (user) {
        authContainer.classList.add('hidden');
        mainApp.classList.remove('hidden');
        window.currentUser = user;
        loadUserProfile(user);
        window.initializeApp?.();
    } else {
        authContainer.classList.remove('hidden');
        mainApp.classList.add('hidden');
    }
});

async function loadUserProfile(user) {
    try {
        const userDoc = await getDoc(doc(db, 'users', user.uid));
        if (userDoc.exists()) {
            window.currentUserData = userDoc.data();
        }
    } catch (error) {
        console.error('Erro ao carregar perfil:', error);
    }
}

window.switchToLogin = (e) => {
    if (e) e.preventDefault();
    document.getElementById('loginPage').classList.remove('hidden');
    document.getElementById('registerPage').classList.add('hidden');
};

window.switchToRegister = (e) => {
    if (e) e.preventDefault();
    document.getElementById('loginPage').classList.add('hidden');
    document.getElementById('registerPage').classList.remove('hidden');
};

export function getCurrentUser() {
    return auth.currentUser;
}