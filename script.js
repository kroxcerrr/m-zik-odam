"use strict";

const STORAGE_KEY = "muzikOdamBlackGoldV1";

const defaultRooms = [
  { id: "room1", name: "Müzik Tutkunları", capacity: 10, code: "GOLD26", visibility: "public", icon: "👑", members: 8, style: "gold" },
  { id: "room2", name: "Gece Modu", capacity: 8, code: "NIGHT8", visibility: "public", icon: "🌙", members: 5, style: "purple" },
  { id: "room3", name: "Anime Vibes", capacity: 10, code: "ANIME1", visibility: "public", icon: "🎧", members: 6, style: "blue" },
  { id: "room4", name: "Yaz Playlisti", capacity: 10, code: "SUMMER", visibility: "public", icon: "☀️", members: 7, style: "green" }
];

function loadState() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (!saved || typeof saved !== "object") throw new Error("Invalid state");

    return {
      rooms: Array.isArray(saved.rooms) ? saved.rooms : [...defaultRooms],
      favorites: Array.isArray(saved.favorites) ? saved.favorites : [],
      songs: Array.isArray(saved.songs) ? saved.songs : [],
      currentRoomId: typeof saved.currentRoomId === "string" ? saved.currentRoomId : null
    };
  } catch {
    return {
      rooms: [...defaultRooms],
      favorites: [],
      songs: [],
      currentRoomId: null
    };
  }
}

let state = loadState();
let toastTimer;

function saveState() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    showToast("Tarayıcı verileri kaydedilemedi.");
  }
}

function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;"
  })[char]);
}

function showToast(message) {
  const toast = document.getElementById("toast");
  toast.textContent = message;
  toast.classList.add("show");

  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove("show"), 2600);
}

function showPage(pageName) {
  const target = document.getElementById(`page-${pageName}`);
  if (!target) return;

  document.querySelectorAll(".page").forEach(page => page.classList.remove("active"));
  target.classList.add("active");

  document.querySelectorAll(".nav-link").forEach(button => {
    button.classList.toggle("active", button.dataset.page === pageName);
  });

  if (pageName === "rooms") renderRooms();
  if (pageName === "favorites") renderFavorites();
  if (pageName === "profile") renderProfile();
  if (pageName === "discover") renderSongs();

  window.scrollTo({ top: 0, behavior: "smooth" });
}

function getRoom(roomId) {
  return state.rooms.find(room => room.id === roomId);
}

function roomCard(room) {
  const favorite = state.favorites.includes(room.id);
  const safeId = escapeHTML(room.id);

  return `
    <article class="room-card">
      <div class="room-cover cover-${escapeHTML(room.style || "gold")}">${escapeHTML(room.icon || "🎵")}</div>
      <div class="room-card-body">
        <div class="room-card-top">
          <h3>${escapeHTML(room.name)}</h3>
          <button class="heart-button" data-favorite="${safeId}" aria-label="Favorilere ekle">${favorite ? "♥" : "♡"}</button>
        </div>
        <p>${room.members || 1} kişi · ${room.visibility === "private" ? "Davetli" : "Herkese açık"}</p>
        <div class="room-card-bottom">
          <small>♧ ${room.members || 1}/${room.capacity} kişi</small>
          <button class="join-small" data-enter-room="${safeId}">Odaya Gir →</button>
        </div>
      </div>
    </article>
  `;
}

function renderRooms() {
  const container = document.getElementById("allRooms");
  if (!container) return;

  if (!state.rooms.length) {
    container.innerHTML = '<div class="empty-state">Henüz odan yok. İlk odanı oluşturabilirsin!</div>';
    return;
  }

  container.innerHTML = state.rooms.map(roomCard).join("");
}

function renderHome() {
  const container = document.getElementById("popularRooms");
  if (!container) return;
  container.innerHTML = state.rooms.slice(0, 4).map(roomCard).join("");
}

function renderFavorites() {
  const container = document.getElementById("favoriteRooms");
  if (!container) return;

  const favorites = state.rooms.filter(room => state.favorites.includes(room.id));

  container.innerHTML = favorites.length
    ? favorites.map(roomCard).join("")
    : '<div class="empty-state">Henüz favori odan yok. Beğendiğin odaların kalp simgesine basabilirsin. ♡</div>';
}

function renderProfile() {
  document.getElementById("roomCount").textContent = state.rooms.length;
  document.getElementById("favoriteCount").textContent = state.favorites.length;
  document.getElementById("songCount").textContent = state.songs.length;
}

function openModal(id) {
  const modal = document.getElementById(id);
  if (modal) modal.classList.add("open");
}

function closeModal(modal) {
  if (modal) modal.classList.remove("open");
}

function createRoom(event) {
  event.preventDefault();

  const nameInput = document.getElementById("roomName");
  const capacityInput = document.getElementById("roomCapacity");
  const visibilityInput = document.getElementById("roomVisibility");

  const name = nameInput.value.trim();
  const capacity = Number(capacityInput.value);

  if (!name) {
    showToast("Lütfen oda adı yaz.");
    return;
  }

  if (!Number.isInteger(capacity) || capacity < 1 || capacity > 10) {
    showToast("Oda kapasitesi 1 ile 10 arasında olmalı.");
    return;
  }

  let code;
  const characters = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

  for (let attempt = 0; attempt < 20; attempt++) {
    code = Array.from({ length: 6 }, () =>
      characters[Math.floor(Math.random() * characters.length)]
    ).join("");

    if (!state.rooms.some(room => room.code === code)) break;
    code = null;
  }

  if (!code) {
    showToast("Kod oluşturulamadı. Tekrar dene.");
    return;
  }

  const room = {
    id: "room-" + Date.now() + "-" + Math.random().toString(36).slice(2, 7),
    name,
    capacity,
    code,
    visibility: visibilityInput.value === "private" ? "private" : "public",
    icon: "🎵",
    members: 1,
    style: "gold",
    queue: [],
    chat: []
  };

  state.rooms.unshift(room);
  state.currentRoomId = room.id;
  saveState();

  document.getElementById("createForm").reset();
  closeModal(document.getElementById("createModal"));
  openRoom(room.id);
  showToast("Odan oluşturuldu! Kodun: " + code);
}

function joinRoom(event) {
  event.preventDefault();

  const code = document.getElementById("joinCode").value.trim().toUpperCase();
  const room = state.rooms.find(item => item.code.toUpperCase() === code);

  if (!room) {
    showToast("Bu kodla aynı tarayıcıda bir oda bulunamadı.");
    return;
  }

  if ((room.members || 1) >= room.capacity) {
    showToast("Bu oda dolu.");
    return;
  }

  state.currentRoomId = room.id;
  saveState();

  document.getElementById("joinForm").reset();
  closeModal(document.getElementById("joinModal"));
  openRoom(room.id);
}

function openRoom(roomId) {
  const room = getRoom(roomId);
  if (!room) {
    showToast("Oda bulunamadı.");
    return;
  }

  state.currentRoomId = room.id;
  saveState();

  document.getElementById("detailName").textContent = room.name;
  document.getElementById("detailCover").textContent = room.icon || "🎵";
  document.getElementById("detailMeta").textContent =
    `${room.members || 1} kişi · ${room.visibility === "private" ? "Sadece davetliler" : "Herkese hoş geldin!"}`;

  renderQueue(room);
  renderChat(room);
  showPage("room-detail");
}

function toggleFavorite(roomId) {
  if (state.favorites.includes(roomId)) {
    state.favorites = state.favorites.filter(id => id !== roomId);
    showToast("Favorilerinden çıkarıldı.");
  } else {
    state.favorites.push(roomId);
    showToast("Favorilerine eklendi. ♥");
  }

  saveState();
  renderHome();
  renderRooms();
  renderFavorites();
  renderProfile();
}

function renderQueue(room) {
  const container = document.getElementById("queueList");
  const queue = Array.isArray(room.queue) ? room.queue : [];

  if (!queue.length) {
    container.innerHTML = '<div class="empty-state">Henüz şarkı eklenmedi.</div>';
    document.getElementById("nowPlaying").textContent = "Henüz şarkı yok";
    return;
  }

  document.getElementById("nowPlaying").textContent = queue[0];

  container.innerHTML = queue.map((song, index) => `
    <div class="song-item">
      <div class="song-icon">♫</div>
      <div><strong>${escapeHTML(song)}</strong><small>${index === 0 ? "İlk sırada" : "Sırada bekliyor"}</small></div>
      <span class="song-action">${index + 1}</span>
    </div>
  `).join("");
}

function addSongToQueue(event) {
  event.preventDefault();

  const input = document.getElementById("queueInput");
  const song = input.value.trim();
  const room = getRoom(state.currentRoomId);

  if (!room) {
    showToast("Önce bir oda açmalısın.");
    return;
  }

  if (!song) return;

  if (!Array.isArray(room.queue)) room.queue = [];
  if (room.queue.length >= 60) {
    showToast("Şarkı listesi dolu.");
    return;
  }

  room.queue.push(song);
  input.value = "";
  saveState();
  renderQueue(room);
  showToast("Şarkı listeye eklendi.");
}

function renderSongs() {
  const container = document.getElementById("songList");
  if (!container) return;

  if (!state.songs.length) {
    container.innerHTML = '<div class="empty-state">Henüz şarkı eklemedin. Yukarıdan şarkı adı yazabilirsin.</div>';
    return;
  }

  container.innerHTML = state.songs.map((song, index) => `
    <div class="song-item">
      <div class="song-icon">♫</div>
      <div><strong>${escapeHTML(song)}</strong><small>Senin listen</small></div>
      <button class="song-action" data-remove-song="${index}">Kaldır</button>
    </div>
  `).join("");
}

function addSong(event) {
  if (event) event.preventDefault();

  const input = document.getElementById("songSearch");
  const song = input.value.trim();

  if (!song) {
    showToast("Önce şarkı adı yaz.");
    return;
  }

  if (state.songs.length >= 100) {
    showToast("Şarkı listen dolu.");
    return;
  }

  state.songs.unshift(song);
  input.value = "";
  saveState();
  renderSongs();
  renderProfile();
  showToast("Şarkı listene eklendi.");
}

function renderChat(room) {
  const container = document.getElementById("chatMessages");
  const messages = Array.isArray(room.chat) ? room.chat : [];

  if (!messages.length) {
    container.innerHTML = '<div class="chat-message"><b>Müzik Odam</b><p>Odaya hoş geldin! 🎧</p></div>';
    return;
  }

  container.innerHTML = messages.map(message => `
    <div class="chat-message">
      <b>${escapeHTML(message.name || "Misafir")}</b>
      <p>${escapeHTML(message.text || "")}</p>
    </div>
  `).join("");

  container.scrollTop = container.scrollHeight;
}

function sendChat(event) {
  event.preventDefault();

  const input = document.getElementById("chatInput");
  const message = input.value.trim();
  const room = getRoom(state.currentRoomId);

  if (!room || !message) return;

  if (!Array.isArray(room.chat)) room
