/* Gestão de Perfil */

import { doc, getDoc, updateDoc, collection, query, where, getDocs, arrayUnion, arrayRemove } from "https://www.gstatic.com/firebasejs/10.7.0/firebase-firestore.js";
import { db, storage } from "./firebase.js";
import { ref, uploadBytes, getDownloadURL } from "https://www.gstatic.com/firebasejs/10.7.0/firebase-storage.js";
import { getCurrentUser } from "./auth.js";

const editProfileBtn = document.getElementById('editProfileBtn');
const editProfileForm = document.getElementById('editProfileForm');
const editBio = document.getElementById('editBio');
const bioCharCount = document.getElementById('bioCharCount');

editProfileBtn?.addEventListener('click', openEditProfileModal);
editProfileForm?.addEventListener('submit', saveProfileChanges);
editBio?.addEventListener('input', (e) => { bioCharCount.textContent = e.target.value.length; });

async function openEditProfileModal() {
    const user = getCurrentUser();
    if (!user) return;
    try {
        const userDoc = await getDoc(doc(db, 'users', user.uid));
        if (userDoc.exists()) {
            const userData = userDoc.data();
            document.getElementById('editName').value = userData.displayName || '';
            document.getElementById('editBio').value = userData.bio || '';
            bioCharCount.textContent = (userData.bio || '').length;
        }
        document.getElementById('editProfileModal').classList.remove('hidden');
    } catch (error) {
        showToast('Erro ao carregar dados do perfil', 'error');
    }
}

async function saveProfileChanges(e) {
    e.preventDefault();
    const user = getCurrentUser();
    if (!user) return;
    
    showLoading(true);
    try {
        const displayName = document.getElementById('editName').value.trim();
        const bio = document.getElementById('editBio').value.trim();
        const photoFile = document.getElementById('editPhoto').files[0];
        
        if (!displayName) {
            showToast('Nome não pode estar vazio', 'error');
            return;
        }
        
        const updateData = { displayName, bio };
        
        if (photoFile) {
            const allowedTypes = ['image/jpeg', 'image/png', 'image/webp'];
            const maxSize = 2 * 1024 * 1024;
            
            if (!allowedTypes.includes(photoFile.type)) {
                showToast('Apenas JPEG, PNG e WebP são permitidos', 'error');
                return;
            }
            
            if (photoFile.size > maxSize) {
                showToast('Arquivo deve ser menor que 2MB', 'error');
                return;
            }
            
            const storageRef = ref(storage, `avatars/${user.uid}/${Date.now()}`);
            const snapshot = await uploadBytes(storageRef, photoFile);
            const photoURL = await getDownloadURL(snapshot.ref);
            updateData.photoURL = photoURL;
        }
        
        await updateDoc(doc(db, 'users', user.uid), updateData);
        window.currentUserData = { ...window.currentUserData, ...updateData };
        
        showToast('Perfil atualizado com sucesso!', 'success');
        updateProfileUI();
        window.closeModal('editProfileModal');
    } catch (error) {
        showToast('Erro ao guardar perfil', 'error');
    } finally {
        showLoading(false);
    }
}

export async function updateProfileUI() {
    const user = getCurrentUser();
    if (!user) return;
    
    try {
        const userDoc = await getDoc(doc(db, 'users', user.uid));
        if (userDoc.exists()) {
            const userData = userDoc.data();
            document.getElementById('profileName').textContent = userData.displayName || 'Utilizador';
            document.getElementById('profileEmail').textContent = userData.email;
            document.getElementById('profileBio').textContent = userData.bio || 'Sem bio';
            updateAvatarDisplay('profileAvatar', userData.photoURL, userData.displayName);
            
            const entriesQuery = query(collection(db, 'entries'), where('userId', '==', user.uid));
            const entriesSnapshot = await getDocs(entriesQuery);
            document.getElementById('entriesCount').textContent = entriesSnapshot.size;
            document.getElementById('followersCount').textContent = userData.followers?.length || 0;
            document.getElementById('followingCount').textContent = userData.following?.length || 0;
        }
    } catch (error) {
        console.error('Erro ao atualizar UI do perfil:', error);
    }
}

export async function showPublicProfile(userId) {
    try {
        const userDoc = await getDoc(doc(db, 'users', userId));
        if (!userDoc.exists()) {
            showToast('Utilizador não encontrado', 'error');
            return;
        }
        
        const userData = userDoc.data();
        const currentUser = getCurrentUser();
        const isOwnProfile = currentUser?.uid === userId;
        
        document.getElementById('myProfileSection').classList.add('hidden');
        document.getElementById('publicProfileSection').classList.remove('hidden');
        
        document.getElementById('publicProfileName').textContent = userData.displayName;
        document.getElementById('publicProfileBio').textContent = userData.bio || 'Sem bio';
        updateAvatarDisplay('publicProfileAvatar', userData.photoURL, userData.displayName);
        
        const entriesQuery = query(collection(db, 'entries'), where('userId', '==', userId), where('isPublic', '==', true));
        const entriesSnapshot = await getDocs(entriesQuery);
        document.getElementById('publicEntriesCount').textContent = entriesSnapshot.size;
        document.getElementById('publicFollowersCount').textContent = userData.followers?.length || 0;
        
        const followButton = document.getElementById('followButton');
        const isFollowing = currentUser && userData.followers?.includes(currentUser.uid);
        
        if (isOwnProfile) {
            followButton.style.display = 'none';
        } else {
            followButton.style.display = 'inline-flex';
            followButton.textContent = isFollowing ? '✓ Seguindo' : '+ Seguir';
            followButton.onclick = () => toggleFollowUser(userId, userData);
        }
        
        const entriesContainer = document.getElementById('publicProfileEntries');
        entriesContainer.innerHTML = '';
        for (const docSnap of entriesSnapshot.docs) {
            const entry = docSnap.data();
            entriesContainer.appendChild(createFeedItem(entry, docSnap.id, userData));
        }
        
    } catch (error) {
        showToast('Erro ao carregar perfil', 'error');
    }
}

window.backToMyProfile = () => {
    document.getElementById('publicProfileSection').classList.add('hidden');
    document.getElementById('myProfileSection').classList.remove('hidden');
};

async function toggleFollowUser(userId, userData) {
    const currentUser = getCurrentUser();
    if (!currentUser) return;
    
    showLoading(true);
    try {
        const isFollowing = userData.followers?.includes(currentUser.uid);
        
        if (isFollowing) {
            await updateDoc(doc(db, 'users', userId), { followers: arrayRemove(currentUser.uid) });
            await updateDoc(doc(db, 'users', currentUser.uid), { following: arrayRemove(userId) });
            showToast('Deixou de seguir este utilizador', 'success');
        } else {
            await updateDoc(doc(db, 'users', userId), { followers: arrayUnion(currentUser.uid) });
            await updateDoc(doc(db, 'users', currentUser.uid), { following: arrayUnion(userId) });
            showToast('Agora está a seguir este utilizador', 'success');
        }
        
        await showPublicProfile(userId);
    } catch (error) {
        showToast('Erro ao seguir utilizador', 'error');
    } finally {
        showLoading(false);
    }
}

export function updateAvatarDisplay(elementId, photoURL, displayName) {
    const element = document.getElementById(elementId);
    if (!element) return;
    element.innerHTML = '';
    
    if (photoURL) {
        const img = document.createElement('img');
        img.src = photoURL;
        element.appendChild(img);
    } else {
        const initials = displayName?.split(' ')?.map(n => n[0])?.join('')?.toUpperCase()?.slice(0, 2) || '👤';
        element.textContent = initials;
    }
}

export function createFeedItem(entry, entryId, userData) {
    const moodEmojis = { happy: '😊', sad: '😢', angry: '😠', calm: '😌', excited: '🤩', anxious: '😰', romantic: '😍', motivated: '💪' };
    const item = document.createElement('div');
    item.className = 'feed-item';
    
    const dateFormatted = new Date(entry.timestamp?.toDate?.() || entry.timestamp).toLocaleDateString('pt-PT', { day: 'short', month: 'short', hour: '2-digit', minute: '2-digit' });
    
    let content = `
        <div class="feed-item-header">
            <div class="avatar" onclick="showPublicProfile('${entry.userId}')"></div>
            <div class="feed-item-user">
                <div class="feed-item-name" onclick="showPublicProfile('${entry.userId}')">${userData?.displayName || 'Utilizador'}</div>
                <div class="feed-item-time">${dateFormatted}</div>
            </div>
            ${entry.moodTag ? `<span class="feed-item-mood">${moodEmojis[entry.moodTag]}</span>` : ''}
        </div>
        <div class="feed-item-text">${entry.texto}</div>
    `;
    
    if (entry.link) {
        content += `<div class="feed-item-music"><i class="fas fa-music"></i><a href="${entry.link}" target="_blank">🎵 Ver música</a></div>`;
    }
    
    content += `<div class="feed-item-actions"><button class="feed-item-action" onclick="likeEntry('${entryId}')"><i class="fas fa-heart"></i><span id="likes-${entryId}">0</span></button></div>`;
    
    item.innerHTML = content;
    const avatarEl = item.querySelector('.avatar');
    updateAvatarDisplay(avatarEl.id = `avatar-${entryId}`, userData?.photoURL, userData?.displayName);
    
    return item;
}

window.showPublicProfile = showPublicProfile;
import { Timestamp } from "https://www.gstatic.com/firebasejs/10.7.0/firebase-firestore.js";