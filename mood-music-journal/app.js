/* Aplicação Principal - Journal, Groups, Chat */

import { collection, addDoc, getDocs, doc, query, where, orderBy, onSnapshot, updateDoc, deleteDoc, getDoc, arrayUnion, arrayRemove, Timestamp } from "https://www.gstatic.com/firebasejs/10.7.0/firebase-firestore.js";
import { db, storage } from "./firebase.js";
import { getCurrentUser } from "./auth.js";
import { showPublicProfile, updateProfileUI, createFeedItem } from "./profile.js";
import { ref, uploadBytes, getDownloadURL } from "https://www.gstatic.com/firebasejs/10.7.0/firebase-storage.js";

window.initializeApp = async function() {
    console.log('🚀 Inicializando aplicação...');
    await updateProfileUI();
    await loadJournalEntries();
    await loadGroups();
    await loadExploreEntries();
};

window.switchPage = (pageName) => {
    document.querySelectorAll('.page').forEach(page => page.classList.add('hidden'));
    document.getElementById(pageName).classList.remove('hidden');
    
    document.querySelectorAll('.nav-item').forEach(item => item.classList.remove('active'));
    event.target.closest('.nav-item')?.classList.add('active');
};

const entryForm = document.getElementById('entryForm');
const entryText = document.getElementById('entryText');
const charCount = document.getElementById('charCount');

entryText?.addEventListener('input', (e) => { charCount.textContent = e.target.value.length; });

entryForm?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const user = getCurrentUser();
    if (!user) return;
    
    const texto = entryText.value.trim();
    const link = document.getElementById('musicLink').value.trim();
    const moodTag = document.getElementById('moodSelect').value;
    const isPublic = document.getElementById('isPublic').checked;
    
    if (!texto || !moodTag) {
        showToast('Preencha todos os campos obrigatórios', 'error');
        return;
    }
    
    showLoading(true);
    try {
        await addDoc(collection(db, 'entries'), {
            userId: user.uid,
            texto, link: link || null, timestamp: Timestamp.now(), moodTag, isPublic, likes: [], createdAt: new Date()
        });
        showToast('Entrada publicada!', 'success');
        entryForm.reset();
        charCount.textContent = '0';
        await loadJournalEntries();
    } catch (error) {
        showToast('Erro ao publicar', 'error');
    } finally {
        showLoading(false);
    }
});

async function loadJournalEntries() {
    const user = getCurrentUser();
    if (!user) return;
    
    try {
        const q = query(collection(db, 'entries'), where('userId', '==', user.uid), orderBy('timestamp', 'desc'));
        const snapshot = await getDocs(q);
        const journalFeed = document.getElementById('journalFeed');
        journalFeed.innerHTML = '';
        
        for (const docSnap of snapshot.docs) {
            const entry = docSnap.data();
            const userData = await getDoc(doc(db, 'users', user.uid));
            const item = createJournalItem(entry, docSnap.id, userData.data());
            journalFeed.appendChild(item);
        }
    } catch (error) {
        console.error('Erro ao carregar entradas:', error);
    }
}

function createJournalItem(entry, entryId, userData) {
    const moodEmojis = { happy: '😊', sad: '😢', angry: '😠', calm: '😌', excited: '🤩', anxious: '😰', romantic: '😍', motivated: '💪' };
    const item = document.createElement('div');
    item.className = 'feed-item';
    
    const dateFormatted = new Date(entry.timestamp.toDate()).toLocaleDateString('pt-PT', { day: 'short', month: 'short', hour: '2-digit', minute: '2-digit' });
    
    let content = `
        <div class="feed-item-header">
            <div class="avatar" id="avatar-${entryId}"></div>
            <div class="feed-item-user">
                <div class="feed-item-name">${userData?.displayName || 'Você'}</div>
                <div class="feed-item-time">${dateFormatted}</div>
            </div>
            ${entry.moodTag ? `<span class="feed-item-mood">${moodEmojis[entry.moodTag]}</span>` : ''}
        </div>
        <div class="feed-item-text">${entry.texto}</div>
    `;
    
    if (entry.link) {
        content += `<div class="feed-item-music"><i class="fas fa-music"></i><a href="${entry.link}" target="_blank">🎵 Ver música</a></div>`;
    }
    
    content += `
        <div class="feed-item-actions">
            <button class="feed-item-action" onclick="editEntry('${entryId}')"><i class="fas fa-edit"></i> Editar</button>
            <button class="feed-item-action" onclick="deleteEntry('${entryId}')"><i class="fas fa-trash"></i> Apagar</button>
        </div>
    `;
    
    item.innerHTML = content;
    return item;
}

window.editEntry = async (entryId) => {
    const newText = prompt('Editar entrada:', '');
    if (!newText || newText.length > 280) return;
    
    showLoading(true);
    try {
        await updateDoc(doc(db, 'entries', entryId), { texto: newText });
        showToast('Entrada atualizada', 'success');
        await loadJournalEntries();
    } catch (error) {
        showToast('Erro ao editar', 'error');
    } finally {
        showLoading(false);
    }
};

window.deleteEntry = async (entryId) => {
    if (!confirm('Apagar esta entrada?')) return;
    showLoading(true);
    try {
        await deleteDoc(doc(db, 'entries', entryId));
        showToast('Entrada apagada', 'success');
        await loadJournalEntries();
    } catch (error) {
        showToast('Erro ao apagar', 'error');
    } finally {
        showLoading(false);
    }
};

window.likeEntry = async (entryId) => {
    const user = getCurrentUser();
    if (!user) return;
    try {
        const entryRef = doc(db, 'entries', entryId);
        const entrySnap = await getDoc(entryRef);
        const likes = entrySnap.data().likes || [];
        
        if (likes.includes(user.uid)) {
            await updateDoc(entryRef, { likes: arrayRemove(user.uid) });
        } else {
            await updateDoc(entryRef, { likes: arrayUnion(user.uid) });
        }
        
        const likesEl = document.getElementById(`likes-${entryId}`);
        if (likesEl) likesEl.textContent = likes.length + (likes.includes(user.uid) ? -1 : 1);
    } catch (error) {
        console.error('Erro ao curtir:', error);
    }
};

async function loadExploreEntries() {
    const user = getCurrentUser();
    if (!user) return;
    try {
        const snapshot = await getDocs(query(collection(db, 'entries'), where('isPublic', '==', true), orderBy('timestamp', 'desc')));
        const exploreFeed = document.getElementById('exploreFeed');
        exploreFeed.innerHTML = '';
        
        for (const docSnap of snapshot.docs) {
            const entry = docSnap.data();
            const userData = await getDoc(doc(db, 'users', entry.userId));
            exploreFeed.appendChild(createFeedItem(entry, docSnap.id, userData.data()));
        }
    } catch (error) {
        console.error('Erro ao carregar exploração:', error);
    }
}

document.getElementById('exploreFilterMood')?.addEventListener('change', loadExploreEntries);
document.getElementById('exploreAllBtn')?.addEventListener('click', function() {
    document.getElementById('exploreAllBtn').classList.add('active');
    document.getElementById('exploreFollowingBtn').classList.remove('active');
    loadExploreEntries();
});

const createGroupForm = document.getElementById('createGroupForm');
const createGroupBtn = document.getElementById('createGroupBtn');

createGroupBtn?.addEventListener('click', () => {
    document.getElementById('createGroupModal').classList.remove('hidden');
});

createGroupForm?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const user = getCurrentUser();
    if (!user) return;
    
    const name = document.getElementById('groupName').value.trim();
    const desc = document.getElementById('groupDesc').value.trim();
    const isPrivate = document.getElementById('groupPrivate').checked;
    
    showLoading(true);
    try {
        await addDoc(collection(db, 'groups'), {
            nome: name, descricao: desc, photoURL: null, createdBy: user.uid, createdAt: Timestamp.now(), members: [user.uid], isPrivate
        });
        showToast('Grupo criado!', 'success');
        createGroupForm.reset();
        window.closeModal('createGroupModal');
        await loadGroups();
    } catch (error) {
        showToast('Erro ao criar grupo', 'error');
    } finally {
        showLoading(false);
    }
});

async function loadGroups() {
    const user = getCurrentUser();
    if (!user) return;
    try {
        const snapshot = await getDocs(collection(db, 'groups'));
        const groupsList = document.getElementById('groupsList');
        groupsList.innerHTML = '';
        
        for (const docSnap of snapshot.docs) {
            const group = docSnap.data();
            const isMember = group.members.includes(user.uid);
            
            const card = document.createElement('div');
            card.className = 'group-card';
            card.innerHTML = `
                <div class="group-card-image">👥</div>
                <div class="group-card-content">
                    <div class="group-card-name">${group.nome}</div>
                    <div class="group-card-desc">${group.descricao}</div>
                    <div class="group-card-members">👥 ${group.members.length} membros</div>
                    <div class="group-card-actions">
                        ${isMember ? `<button class="btn btn-primary" onclick="enterGroupChat('${docSnap.id}', '${group.nome}')"><i class="fas fa-comments"></i> Chat</button>` : `<button class="btn btn-primary" onclick="joinGroup('${docSnap.id}')"><i class="fas fa-plus"></i> Entrar</button>`}
                    </div>
                </div>
            `;
            groupsList.appendChild(card);
        }
    } catch (error) {
        console.error('Erro ao carregar grupos:', error);
    }
}

window.joinGroup = async (groupId) => {
    const user = getCurrentUser();
    if (!user) return;
    showLoading(true);
    try {
        await updateDoc(doc(db, 'groups', groupId), { members: arrayUnion(user.uid) });
        showToast('Entrou no grupo!', 'success');
        await loadGroups();
    } catch (error) {
        showToast('Erro ao entrar no grupo', 'error');
    } finally {
        showLoading(false);
    }
};

window.enterGroupChat = (groupId, groupName) => {
    window.currentGroupId = groupId;
    document.querySelectorAll('.page').forEach(p => p.classList.add('hidden'));
    document.getElementById('groupChatPage').classList.remove('hidden');
    document.getElementById('groupChatTitle').textContent = groupName;
};

window.backToGroups = () => {
    document.getElementById('groupChatPage').classList.add('hidden');
    document.getElementById('groupsPage').classList.remove('hidden');
    window.currentGroupId = null;
};

window.closeModal = (modalId) => {
    document.getElementById(modalId).classList.add('hidden');
};

window.showToast = (message, type = 'info') => {
    const container = document.getElementById('toastContainer');
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.textContent = message;
    container.appendChild(toast);
    setTimeout(() => { toast.style.animation = 'slideInRight 0.3s ease reverse'; setTimeout(() => toast.remove(), 300); }, 3000);
};

window.showLoading = (show) => {
    const spinner = document.getElementById('loadingSpinner');
    if (show) spinner.classList.remove('hidden');
    else spinner.classList.add('hidden');
};

console.log('✅ App carregado com sucesso!');