(() => {
  "use strict";
  const STORAGE_KEY = "muzikOdamStarterV1";
  const state = { rooms: [], favorites: [] };
  let currentRoomId = null;

  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];

  function loadState() {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "null");
      if (saved && Array.isArray(saved.rooms) && Array.isArray(saved.favorites)) {
        state.rooms = saved.rooms;
        state.favorites = saved.favorites;
      }
    } catch (error) {
      console.warn("Kayıtlı demo verileri okunamadı:", error);
    }
  }

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (error) {
      showToast("Tarayıcı verileri kaydedemedi. Depolama alanını kontrol et.");
    }
  }

  function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, (char) => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
    })[char]);
  }

  function showToast(message) {
    const toast = $("#toast");
    toast.textContent = message;
    toast.style.display = "block";
    window.clearTimeout(showToast.timer);
    showToast.timer = window.setTimeout(() => { toast.style.display = "none"; }, 2800);
  }

  // Capacity-based free queue: 1 person = 15, 2 = 20, ... 10 = 60.
  function queueLimit(capacity) {
    return 10 + (Number(capacity) * 5);
  }

  function makeRoomCode() {
    const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    let code;
    do {
      code = Array.from({ length: 6 }, () => chars[Math.floor(Math.random() * chars.length)]).join("");
    } while (state.rooms.some((room) => room.code === code));
    return code;
  }

  function setView(name) {
    const targetId = name === "room-detail" ? "room-detail" : name;
    $$(".view").forEach((view) => view.classList.toggle("active", view.id === `view-${targetId}`));
    $$("[data-view]").forEach((button) => {
      const active = button.dataset.view === name;
      button.classList.toggle("active", active);
    });
    const labels = { home: "Ana sayfa", rooms: "Odalarım", favorites: "Favoriler", friends: "Arkadaşlar", premium: "Premium", "room-detail": "Oda" };
    $("#pageCrumb").textContent = labels[name] || "Müzik Odam";
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function openModal(id) {
    const modal = document.getElementById(id);
    if (!modal) return;
    modal.classList.add("show");
    modal.setAttribute("aria-hidden", "false");
    const firstInput = $("input", modal);
    if (firstInput) window.setTimeout(() => firstInput.focus(), 80);
  }

  function closeModals() {
    $$(".modal-backdrop").forEach((modal) => {
      modal.classList.remove("show");
      modal.setAttribute("aria-hidden", "true");
    });
  }

  function roomCard(room) {
    return `
      <article class="room-card">
        <div class="room-card-top"><span class="room-symbol">♫</span><span class="room-private">✦ ÖZEL ODA</span></div>
        <h3>${escapeHTML(room.name)}</h3>
        <p>${room.capacity} kişilik oda · Davetli erişimi</p>
        <div class="room-meta"><span>Kod <b>${escapeHTML(room.code)}</b></span><span>${room.queue.length}/${queueLimit(room.capacity)} parça</span></div>
        <button class="button button-outline" data-open-room="${escapeHTML(room.id)}">Odayı aç <span>→</span></button>
      </article>`;
  }

  function renderRooms() {
    const html = state.rooms.length
      ? state.rooms.map(roomCard).join("")
      : '<div class="empty-state">Henüz bir odan yok.<br>İlk odanı oluşturmak için “Oda oluştur” butonuna bas.</div>';
    $("#homeRooms").innerHTML = html;
    $("#allRooms").innerHTML = html;
  }

  function renderFavorites() {
    const list = $("#favoriteList");
    if (!state.favorites.length) {
      list.innerHTML = '<div class="empty-state">Henüz favori parçan yok. Bir oda içinde parça ekleyip kalp simgesini kullanabilirsin.</div>';
      return;
    }
    list.innerHTML = state.favorites.map((title) => `
      <div class="track-row"><span class="track-art">♫</span><span class="track-info"><b>${escapeHTML(title)}</b><small>Favori demo parça</small></span><button class="heart-button" data-remove-favorite="${escapeHTML(title)}" aria-label="Favorilerden çıkar">♥</button></div>`).join("");
  }

  function openRoom(id) {
    const room = state.rooms.find((item) => item.id === id);
    if (!room) {
      showToast("Bu oda bu tarayıcıda bulunamadı.");
      return;
    }
    currentRoomId = room.id;
    $("#detailCode").textContent = room.code;
    $("#detailTitle").textContent = room.name;
    $("#detailMembers").textContent = `${room.capacity} kişilik özel oda · Bu tarayıcıdaki demo`;
    renderRoomContents(room);
    setView("room-detail");
  }

  function renderRoomContents(room) {
    $("#queueLimit").textContent = `${room.queue.length} / ${queueLimit(room.capacity)} parça`;
    const queue = $("#queueList");
    queue.innerHTML = room.queue.length ? room.queue.map((track, index) => {
      const isFavorite = state.favorites.includes(track.title);
      return `<div class="queue-track"><span class="queue-number">${String(index + 1).padStart(2, "0")}</span><b>${escapeHTML(track.title)}</b><button data-favorite-track="${escapeHTML(track.title)}" aria-label="Favoriye ekle">${isFavorite ? "♥" : "♡"}</button></div>`;
    }).join("") : '<div class="empty-state">Liste henüz boş. İlk parçanın adını ekle.</div>';

    const chat = $("#chatMessages");
    if (!room.notes.length) {
      chat.innerHTML = '<p class="muted small">Buraya odan için not bırakabilirsin. Canlı sohbet sonraki sürümde eklenecek.</p>';
    } else {
      chat.innerHTML = room.notes.map((note) => `<div class="chat-note"><small>${escapeHTML(note.user)}</small>${escapeHTML(note.text)}</div>`).join("");
    }
  }

  function createRoom(event) {
    event.preventDefault();
    const name = $("#roomName").value.trim();
    const capacity = Number($("#roomCapacity").value);
    if (!name) {
      showToast("Önce odana bir isim ver.");
      $("#roomName").focus();
      return;
    }
    if (!Number.isInteger(capacity) || capacity < 1 || capacity > 10) {
      showToast("Oda kapasitesi 1 ile 10 arasında olmalı.");
      return;
    }
    const room = {
      id: (window.crypto && crypto.randomUUID) ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(16).slice(2)}`,
      name,
      capacity,
      code: makeRoomCode(),
      queue: [],
      notes: [],
      createdAt: new Date().toISOString()
    };
    state.rooms.unshift(room);
    saveState();
    renderRooms();
    closeModals();
    $("#roomName").value = "";
    openRoom(room.id);
    showToast(`Odan hazır! Davet kodun: ${room.code}`);
  }

  function joinByCode(event) {
    event.preventDefault();
    const code = $("#joinCode").value.trim().toUpperCase();
    const room = state.rooms.find((item) => item.code === code);
    if (!room) {
      showToast("Bu kodla eşleşen oda bu tarayıcıda bulunamadı. Gerçek davetler için sunucu bağlantısı sonraki aşamada eklenecek.");
      return;
    }
    closeModals();
    $("#joinCode").value = "";
    openRoom(room.id);
  }

  function addTrack() {
    const room = state.rooms.find((item) => item.id === currentRoomId);
    const input = $("#trackInput");
    const title = input.value.trim();
    if (!room) return;
    if (!title) {
      showToast("Önce parça adını yaz.");
      input.focus();
      return;
    }
    if (room.queue.length >= queueLimit(room.capacity)) {
      showToast("Bu odanın ücretsiz şarkı listesi doldu.");
      return;
    }
    room.queue.push({ title });
    saveState();
    input.value = "";
    renderRooms();
    renderRoomContents(room);
    showToast("Parça demo listene eklendi.");
  }

  function addNote(event) {
    event.preventDefault();
    const room = state.rooms.find((item) => item.id === currentRoomId);
    const input = $("#chatInput");
    const text = input.value.trim();
    if (!room || !text) return;
    room.notes.push({ user: "Misafir", text, at: new Date().toISOString() });
    saveState();
    input.value = "";
    renderRoomContents(room);
  }

  async function copyInviteCode() {
    const room = state.rooms.find((item) => item.id === currentRoomId);
    if (!room) return;
    const value = room.code;
    try {
      await navigator.clipboard.writeText(value);
      showToast(`Davet kodu kopyalandı: ${value}`);
    } catch (error) {
      window.prompt("Davet kodunu arkadaşına gönder:", value);
    }
  }

  function updateCapacityHint() {
    const capacity = Number($("#roomCapacity").value);
    $("#capacityHint").textContent = `Bu odanın listesine en fazla ${queueLimit(capacity)} parça eklenebilir.`;
  }

  function bindEvents() {
    $$('[data-view]').forEach((button) => button.addEventListener("click", () => setView(button.dataset.view)));
    $$('[data-open-create]').forEach((button) => button.addEventListener("click", () => openModal("createModal")));
    $$('[data-open-join]').forEach((button) => button.addEventListener("click", () => openModal("joinModal")));
    $$('[data-close]').forEach((button) => button.addEventListener("click", closeModals));

    document.addEventListener("click", (event) => {
      const openButton = event.target.closest("[data-open-room]");
      if (openButton) openRoom(openButton.dataset.openRoom);

      const favoriteButton = event.target.closest("[data-favorite-track]");
      if (favoriteButton) {
        const title = favoriteButton.dataset.favoriteTrack;
        if (!state.favorites.includes(title)) {
          state.favorites.push(title);
          showToast("Favorilerine eklendi.");
        } else {
          state.favorites = state.favorites.filter((item) => item !== title);
          showToast("Favorilerinden çıkarıldı.");
        }
        saveState();
        renderFavorites();
        const room = state.rooms.find((item) => item.id === currentRoomId);
        if (room) renderRoomContents(room);
      }

      const removeFavorite = event.target.closest("[data-remove-favorite]");
      if (removeFavorite) {
        state.favorites = state.favorites.filter((item) => item !== removeFavorite.dataset.removeFavorite);
        saveState();
        renderFavorites();
      }

      if (event.target.classList.contains("modal-backdrop")) closeModals();
    });

    $("#roomForm").addEventListener("submit", createRoom);
    $("#joinForm").addEventListener("submit", joinByCode);
    $("#roomCapacity").addEventListener("change", updateCapacityHint);
    $("#addTrackButton").addEventListener("click", addTrack);
    $("#trackInput").addEventListener("keydown", (event) => { if (event.key === "Enter") addTrack(); });
    $("#chatForm").addEventListener("submit", addNote);
    $("#inviteButton").addEventListener("click", copyInviteCode);
    $("#notificationButton").addEventListener("click", () => showToast("Bildirimler gerçek hesap sistemi eklendiğinde çalışacak."));
    $("#premiumButton").addEventListener("click", () => showToast("Premium üyelik sonraki sürümde etkinleştirilecek."));
    document.addEventListener("keydown", (event) => { if (event.key === "Escape") closeModals(); });
  }

  loadState();
  bindEvents();
  updateCapacityHint();
  renderRooms();
  renderFavorites();
})();
