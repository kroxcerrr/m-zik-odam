"use strict";

const STORAGE_KEY = "muzikOdamBlackGoldV1";

const defaultRooms = [
  { id: "room1", name: "Müzik Tutkunları", capacity: 10, code: "GOLD26", visibility: "public", icon: "👑", members: 8, style: "gold", queue: [], chat: [] },
  { id: "room2", name: "Gece Modu", capacity: 8, code: "NIGHT8", visibility: "public", icon: "🌙", members: 5, style: "purple", queue: [], chat: [] },
  { id: "room3", name: "Anime Vibes", capacity: 10, code: "ANIME1", visibility: "public", icon: "🎧", members: 6, style: "blue", queue: [], chat: [] },
  { id: "room4", name: "Yaz Playlisti", capacity: 10, code: "SUMMER", visibility: "public", icon: "☀️", members: 7, style: "green", queue: [], chat: [] }
];

function loadState() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));

    if (!saved || typeof saved !== "object") throw new Error();

    return {
      rooms: Array.isArray(saved.rooms) ? saved.rooms : [...defaultRooms],
      favorites: Array.isArray(saved.favorites) ? saved.favorites : [],
      songs: Array.isArray(saved.songs) ? saved.songs : [],
      currentRoomId: saved.currentRoomId || null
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
    showToast("Veriler kaydedilemedi.");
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
  if (!toast) return;

  toast.textContent = message;
  toast.classList.add("show");

  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    toast.classList.remove("show");
  }, 2600);
}

function showPage(name) {
  const target = document.getElementById("page-" + name);
  if (!target) return;

  document.querySelectorAll(".page").forEach(page => {
    page.classList.remove("active");
  });

  target.classList.add("active");

  document.querySelectorAll(".nav-link").forEach(button => {
    button.classList.toggle("active", button.dataset.page === name);
  });

  if (name === "rooms") renderRooms();
  if (name === "favorites") renderFavorites();
  if (name === "profile") renderProfile();
  if (name === "discover") renderSongs();

  window.scrollTo({ top: 0, behavior: "smooth" });
}

function getRoom(id) {
  return state.rooms.find(room => room.id === id);
}

function roomCard(room) {
  const favorite = state.favorites.includes(room.id);

  return `
    <article class="room-card">
      <div class="room-cover cover-${escapeHTML(room.style || "gold")}">
        ${escapeHTML(room.icon || "🎵")}
      </div>

      <div class="room-card-body">
        <div class="room-card-top">
          <h3>${escapeHTML(room.name)}</h3>
          <button class="heart-button"
            data-favorite="${escapeHTML(room.id)}"
            aria-label="Favorilere ekle">
            ${favorite ? "♥" : "♡"}
          </button>
        </div>

        <p>${room.members || 1} kişi · ${
          room.visibility === "private" ? "Davetli" : "Herkese açık"
        }</p>

        <div class="room-card-bottom">
          <small>♧ ${room.members || 1}/${room.capacity} kişi</small>
          <button class="join-small" data-enter-room="${escapeHTML(room.id)}">
            Odaya Gir →
          </button>
        </div>
      </div>
    </article>
  `;
}

function renderHome() {
  const container = document.getElementById("popularRooms");
  if (!container) return;

  container.innerHTML = state.rooms.slice(0, 4).map(roomCard).join("");
}

function renderRooms() {
  const container = document.getElementById("allRooms");
  if (!container) return;

  container.innerHTML = state.rooms.length
    ? state.rooms.map(roomCard).join("")
    : '<div class="empty-state">Henüz odan yok. İlk odanı oluştur!</div>';
}

function renderFavorites() {
  const container = document.getElementById("favoriteRooms");
  if (!container) return;

  const favorites = state.rooms.filter(room =>
    state.favorites.includes(room.id)
  );

  container.innerHTML = favorites.length
    ? favorites.map(roomCard).join("")
    : '<div class="empty-state">Henüz favori odan yok. ♡</div>';
}

function renderProfile() {
  document.getElementById("roomCount").textContent = state.rooms.length;
  document.getElementById("favoriteCount").textContent = state.favorites.length;
  document.getElementById("songCount").textContent = state.songs.length;
}

function toggleFavorite(id) {
  if (state.favorites.includes(id)) {
    state.favorites = state.favorites.filter(item => item !== id);
    showToast("Favorilerinden çıkarıldı.");
  } else {
    state.favorites.push(id);
    showToast("Favorilerine eklendi! ♥");
  }

  saveState();
  renderHome();
  renderRooms();
  renderFavorites();
  renderProfile();
}

function openModal(id) {
  document.getElementById(id)?.classList.add("open");
}

function closeModal(modal) {
  modal?.classList.remove("open");
}

function createRoom(event) {
  event.preventDefault();

  const name = document.getElementById("roomName").value.trim();
  const capacity = Number(document.getElementById("roomCapacity").value);
  const visibility = document.getElementById("roomVisibility").value;

  if (!name) {
    showToast("Oda adı yazmalısın.");
    return;
  }

  if (!Number.isInteger(capacity) || capacity < 1 || capacity > 10) {
    showToast("Kapasite 1 ile 10 arasında olmalı.");
    return;
  }

  const characters = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let code = "";

  for (let attempt = 0; attempt < 30; attempt++) {
    code = Array.from({ length: 6 }, () =>
      characters[Math.floor(Math.random() * characters.length)]
    ).join("");

    if (!state.rooms.some(room => room.code === code)) break;
    code = "";
  }

  if (!code) {
    showToast("Kod oluşturulamadı. Tekrar dene.");
    return;
  }

  const room = {
    id: "room-" + Date.now(),
    name,
    capacity,
    code,
    visibility: visibility === "private" ? "private" : "public",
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

  const room = state.rooms.find(item =>
    item.code.toUpperCase() === code
  );

  if (!room) {
    showToast("Oda bulunamadı. Kodunu kontrol et.");
    return;
  }

  state.currentRoomId = room.id;
  saveState();

  document.getElementById("joinForm").reset();
  closeModal(document.getElementById("joinModal"));

  openRoom(room.id);
}

function openRoom(id) {
  const room = getRoom(id);

  if (!room) {
    showToast("Oda bulunamadı.");
    return;
  }

  state.currentRoomId = id;
  saveState();

  document.getElementById("detailName").textContent = room.name;
  document.getElementById("detailCover").textContent = room.icon || "🎵";

  document.getElementById("detailMeta").textContent =
    `${room.members || 1} kişi · Müzik odasına hoş geldin!`;

  renderQueue(room);
  renderChat(room);
  showPage("room-detail");
}

function renderQueue(room) {
  const container = document.getElementById("queueList");
  const queue = Array.isArray(room.queue) ? room.queue : [];

  document.getElementById("nowPlaying").textContent =
    queue.length ? queue[0] : "Henüz şarkı yok";

  container.innerHTML = queue.length
    ? queue.map((song, index) => `
      <div class="song-item">
        <div class="song-icon">♫</div>
        <div>
          <strong>${escapeHTML(song)}</strong>
          <small>${index === 0 ? "İlk sırada" : "Sırada bekliyor"}</small>
        </div>
        <span class="song-action">${index + 1}</span>
      </div>
    `).join("")
    : '<div class="empty-state">Henüz şarkı eklenmedi.</div>';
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
  showToast("Şarkı listeye eklendi!");
}

function renderSongs() {
  const container = document.getElementById("songList");
  if (!container) return;

  container.innerHTML = state.songs.length
    ? state.songs.map((song, index) => `
      <div class="song-item">
        <div class="song-icon">♫</div>
        <div>
          <strong>${escapeHTML(song)}</strong>
          <small>Senin listen</small>
        </div>
        <button class="song-action" data-remove-song="${index}">
          Kaldır
        </button>
      </div>
    `).join("")
    : '<div class="empty-state">Henüz şarkı eklemedin.</div>';
}

function addSong(event) {
  event.preventDefault();

  const input = document.getElementById("songSearch");
  const song = input.value.trim();

  if (!song) {
    showToast("Şarkı adı yazmalısın.");
    return;
  }

  if (state.songs.length >= 100) {
    showToast("Listen dolu.");
    return;
  }

  state.songs.unshift(song);
  input.value = "";

  saveState();
  renderSongs();
  renderProfile();

  showToast("Şarkı listene eklendi!");
}

function renderChat(room) {
  const container = document.getElementById("chatMessages");
  const messages = Array.isArray(room.chat) ? room.chat : [];

  container.innerHTML = messages.length
    ? messages.map(message => `
      <div class="chat-message">
        <b>${escapeHTML(message.name || "Misafir")}</b>
        <p>${escapeHTML(message.text || "")}</p>
      </div>
    `).join("")
    : '<div class="chat-message"><b>Müzik Odam</b><p>Odaya hoş geldin! 🎧</p></div>';

  container.scrollTop = container.scrollHeight;
}

function sendChat(event) {
  event.preventDefault();

  const input = document.getElementById("chatInput");
  const message = input.value.trim();
  const room = getRoom(state.currentRoomId);

  if (!room || !message) return;

  if (!Array.isArray(room.chat)) room.chat = [];

  if (room.chat.length >= 100) room.chat.shift();

  room.chat.push({
    name: "Misafir",
    text: message
  });

  input.value = "";

  saveState();
  renderChat(room);
}

async function copyInviteCode() {
  const room = getRoom(state.currentRoomId);
  if (!room) return;

  try {
    await navigator.clipboard.writeText(room.code);
    showToast("Davet kodu kopyalandı: " + room.code);
  } catch {
    showToast("Davet kodun: " + room.code);
  }
}

function setupEvents() {
  document.addEventListener("click", event => {
    const pageButton = event.target.closest("[data-page]");
    if (pageButton) {
      event.preventDefault();
      showPage(pageButton.dataset.page);
      return;
    }

    const modalButton = event.target.closest("[data-open-modal]");
    if (modalButton) {
      openModal(modalButton.dataset.openModal);
      return;
    }

    if (event.target.closest("[data-close-modal]")) {
      closeModal(event.target.closest(".modal-backdrop"));
      return;
    }

    const favoriteButton = event.target.closest("[data-favorite]");
    if (favoriteButton) {
      toggleFavorite(favoriteButton.dataset.favorite);
      return;
    }

    const roomButton = event.target.closest("[data-enter-room]");
    if (roomButton) {
      openRoom(roomButton.dataset.enterRoom);
      return;
    }

    const removeButton = event.target.closest("[data-remove-song]");
    if (removeButton) {
      const index = Number(removeButton.dataset.removeSong);
      if (Number.isInteger(index) && index >= 0 && index < state.songs.length) {
        state.songs.splice(index, 1);
        saveState();
        renderSongs();
        renderProfile();
        showToast("Şarkı kaldırıldı.");
      }
    }
  });

  document.querySelectorAll(".modal-backdrop").forEach(backdrop => {
    backdrop.addEventListener("click", event => {
      if (event.target === backdrop) closeModal(backdrop);
    });
  });

  document.getElementById("createForm").addEventListener("submit", createRoom);
  document.getElementById("joinForm").addEventListener("submit", joinRoom);
  document.getElementById("queueForm").addEventListener("submit", addSongToQueue);
  document.getElementById("chatForm").addEventListener("submit", sendChat);
  document.getElementById("addSongBtn").addEventListener("click", addSong);
  document.getElementById("inviteBtn").addEventListener("click", copyInviteCode);

  document.getElementById("searchInput").addEventListener("input", event => {
    const query = event.target.value.trim().toLocaleLowerCase("tr");

    if (!query) return;

    showPage("rooms");

    const filtered = state.rooms.filter(room =>
      room.name.toLocaleLowerCase("tr").includes(query)
    );

    document.getElementById("allRooms").innerHTML = filtered.length
      ? filtered.map(roomCard).join("")
      : '<div class="empty-state">Aramana uygun oda bulunamadı.</div>';
  });

  document.getElementById("notificationBtn").addEventListener("click", () => {
    showToast("Şimdilik yeni bildirimin yok.");
  });

  document.getElementById("playBtn").addEventListener("click", () => {
    showToast("Gerçek müzik oynatma henüz bağlanmadı.");
  });

  document.getElementById("previousBtn").addEventListener("click", () => {
    showToast("Oynatıcı henüz demo aşamasında.");
  });

  document.getElementById("nextBtn").addEventListener("click", () => {
    showToast("Oynatıcı henüz demo aşamasında.");
  });

  document.getElementById("shuffleBtn").addEventListener("click", () => {
    showToast("Karıştırma özelliği sonraki sürümde.");
  });

  document.getElementById("repeatBtn").addEventListener("click", () => {
    showToast("Tekrar özelliği sonraki sürümde.");
  });

  document.addEventListener("keydown", event => {
    if (event.key === "Escape") {
      document.querySelectorAll(".modal-backdrop.open").forEach(closeModal);
    }
  });
}

function startApp() {
  setupEvents();
  renderHome();
  renderRooms();
  renderFavorites();
  renderSongs();
  renderProfile();

  if (state.currentRoomId && !getRoom(state.currentRoomId)) {
    state.currentRoomId = null;
    saveState();
  }
}

startApp();
