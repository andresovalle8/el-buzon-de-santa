import {
  SANTA_META,
  SANTA_SYSTEM_PROMPT,
  generateGeminiSantaResponse,
  generateLocalSantaResponse,
  getCategoryMeta,
} from "./system-prompt.js";
import {
  LETTER_STATUSES,
  SantaDataService,
  getStoredFirebaseOverride,
  saveFirebaseOverride,
} from "./data-service.js";

const MAX_MESSAGE_LENGTH = 600;
const GEMINI_KEY_STORAGE = "santa_os_gemini_api_key";
const GEMINI_MODEL_STORAGE = "santa_os_gemini_model";

const dataService = new SantaDataService();
let allLetters = [];
let activeFilter = "todas";
let searchQuery = "";
let isSending = false;
let activeTimers = [];
let lastReceiptText = "";

// Referencias DOM
const snowCanvas = document.getElementById("snow-canvas");
const polarClock = document.getElementById("polar-clock");
const dbStatusPill = document.getElementById("db-status-pill");
const dbStatusText = document.getElementById("db-status-text");
const aiStatusPill = document.getElementById("ai-status-pill");
const aiStatusText = document.getElementById("ai-status-text");
const inboxEyebrow = document.getElementById("inbox-eyebrow");
const formStorageNote = document.getElementById("form-storage-note");

const composeStage = document.getElementById("compose-stage");
const sendingStage = document.getElementById("sending-stage");
const confirmationStage = document.getElementById("confirmation-stage");

const santaForm = document.getElementById("santa-form");
const nameInput = document.getElementById("sender-name");
const countryInput = document.getElementById("sender-country");
const categorySelect = document.getElementById("wish-category");
const messageInput = document.getElementById("letter-message");
const sendBtn = document.getElementById("send-btn");

const nameError = document.getElementById("name-error");
const countryError = document.getElementById("country-error");
const messageError = document.getElementById("message-error");
const charCounter = document.getElementById("char-counter");

const sendingStatusText = document.getElementById("sending-status-text");
const sendingProgress = document.getElementById("sending-progress");
const telemetryLog = document.getElementById("telemetry-log");
const flyingCapsule = document.querySelector(".flying-capsule");

const confirmationEngineTag = document.getElementById("confirmation-engine-tag");
const santaGreeting = document.getElementById("santa-greeting");
const santaMessage = document.getElementById("santa-message");
const metaUnit = document.getElementById("meta-unit");
const metaBay = document.getElementById("meta-bay");
const metaEta = document.getElementById("meta-eta");
const confirmedExcerpt = document.getElementById("confirmed-excerpt");
const confirmationStamp = document.getElementById("confirmation-stamp");
const confirmationDbBadge = document.getElementById("confirmation-db-badge");
const copyReceiptBtn = document.getElementById("copy-receipt-btn");
const writeAnotherBtn = document.getElementById("write-another-btn");

const lettersList = document.getElementById("letters-list");
const lettersCount = document.getElementById("letters-count");
const statRecibida = document.getElementById("stat-recibida");
const statTaller = document.getElementById("stat-taller");
const statLista = document.getElementById("stat-lista");
const searchInput = document.getElementById("search-input");
const filterChips = document.querySelectorAll(".filter-chip");
const exportJsonBtn = document.getElementById("export-json-btn");
const clearAllBtn = document.getElementById("clear-all-btn");
const clearConfirmBar = document.getElementById("clear-confirm-bar");
const confirmClearBtn = document.getElementById("confirm-clear-btn");
const cancelClearBtn = document.getElementById("cancel-clear-btn");
const emptyState = document.getElementById("empty-state");
const emptyStateTitle = document.getElementById("empty-state-title");
const emptyStateText = document.getElementById("empty-state-text");
const seedDemoBtn = document.getElementById("seed-demo-btn");

const openPromptBtn = document.getElementById("open-prompt-btn");
const openConfigBtn = document.getElementById("open-config-btn");
const promptModal = document.getElementById("prompt-modal");
const configModal = document.getElementById("config-modal");
const systemPromptPre = document.getElementById("system-prompt-pre");
const copyPromptBtn = document.getElementById("copy-prompt-btn");

const firebaseJsonInput = document.getElementById("firebase-json-input");
const saveFirebaseBtn = document.getElementById("save-firebase-btn");
const resetFirebaseBtn = document.getElementById("reset-firebase-btn");
const firebaseConfigStatus = document.getElementById("firebase-config-status");

const geminiKeyInput = document.getElementById("gemini-key-input");
const geminiModelInput = document.getElementById("gemini-model-input");
const saveGeminiBtn = document.getElementById("save-gemini-btn");
const clearGeminiBtn = document.getElementById("clear-gemini-btn");
const geminiConfigStatus = document.getElementById("gemini-config-status");

const toastRegion = document.getElementById("toast-region");
const reducedMotionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");

/* -----------------------------------------
   1. Utilidades generales
   ----------------------------------------- */
function showToast(message, isError = false) {
  const toast = document.createElement("div");
  toast.className = `toast${isError ? " toast--error" : ""}`;
  toast.textContent = message;
  toastRegion.appendChild(toast);
  window.setTimeout(() => {
    toast.remove();
  }, 3400);
}

async function copyToClipboard(text, okMessage) {
  try {
    await navigator.clipboard.writeText(text);
    showToast(okMessage);
  } catch {
    showToast("No se pudo copiar automáticamente.", true);
  }
}

function generateTrackingCode() {
  const num = Math.floor(1000 + Math.random() * 9000);
  return `NPQ-2026-${num}`;
}

function formatTimestamp(isoString) {
  try {
    return new Intl.DateTimeFormat("es-ES", {
      day: "numeric",
      month: "short",
      hour: "2-digit",
      minute: "2-digit",
    }).format(new Date(isoString));
  } catch {
    return "Recién enviada";
  }
}

function getGeminiSettings() {
  try {
    const apiKey = window.localStorage.getItem(GEMINI_KEY_STORAGE) || "";
    const model = window.localStorage.getItem(GEMINI_MODEL_STORAGE) || SANTA_META.defaultGeminiModel;
    return { apiKey: apiKey.trim(), model: model.trim() || SANTA_META.defaultGeminiModel };
  } catch {
    return { apiKey: "", model: SANTA_META.defaultGeminiModel };
  }
}

function updateClock() {
  if (!polarClock) return;
  const now = new Date();
  polarClock.textContent = now.toLocaleTimeString("es-ES", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
}

/* -----------------------------------------
   2. Nieve cuántica + constelaciones en Canvas
   ----------------------------------------- */
function initCyberSnowfall() {
  if (!snowCanvas) return;
  const ctx = snowCanvas.getContext("2d");
  if (!ctx) return;

  let width = 0;
  let height = 0;
  let particles = [];
  let rafId = null;

  function makeParticle(randomY = true) {
    const isNode = Math.random() < 0.24;
    const radius = isNode ? 1.6 + Math.random() * 1.4 : 1.0 + Math.random() * 2.4;
    return {
      x: Math.random() * width,
      y: randomY ? Math.random() * height : -12,
      radius,
      speedY: 0.35 + radius * 0.32,
      drift: (Math.random() - 0.5) * 0.4,
      phase: Math.random() * Math.PI * 2,
      isNode,
      color: isNode
        ? Math.random() < 0.5
          ? "56, 242, 255"
          : "46, 242, 155"
        : "235, 250, 255",
      opacity: isNode ? 0.45 + Math.random() * 0.35 : 0.25 + Math.random() * 0.5,
    };
  }

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = window.innerWidth;
    height = window.innerHeight;
    snowCanvas.width = Math.floor(width * dpr);
    snowCanvas.height = Math.floor(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const count = Math.min(110, Math.max(38, Math.floor((width * height) / 15000)));
    particles = Array.from({ length: count }, () => makeParticle(true));
  }

  function renderFrame(animate) {
    ctx.clearRect(0, 0, width, height);

    const nodes = [];
    for (let i = 0; i < particles.length; i += 1) {
      const p = particles[i];
      if (animate) {
        p.phase += 0.012;
        p.y += p.speedY;
        p.x += p.drift + Math.sin(p.phase) * 0.28;
        if (p.y > height + 12) particles[i] = makeParticle(false);
        else if (p.x > width + 12) p.x = -10;
        else if (p.x < -12) p.x = width + 10;
      }

      if (p.isNode) nodes.push(p);

      ctx.beginPath();
      ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(${p.color}, ${p.opacity.toFixed(2)})`;
      ctx.fill();
    }

    // Líneas sutiles tipo red neuronal entre nodos cercanos
    for (let i = 0; i < nodes.length; i += 1) {
      for (let j = i + 1; j < nodes.length; j += 1) {
        const dx = nodes[i].x - nodes[j].x;
        const dy = nodes[i].y - nodes[j].y;
        const dist = Math.hypot(dx, dy);
        if (dist < 110) {
          ctx.beginPath();
          ctx.moveTo(nodes[i].x, nodes[i].y);
          ctx.lineTo(nodes[j].x, nodes[j].y);
          ctx.strokeStyle = `rgba(56, 242, 255, ${(0.12 * (1 - dist / 110)).toFixed(3)})`;
          ctx.lineWidth = 0.8;
          ctx.stroke();
        }
      }
    }
  }

  function loop() {
    renderFrame(true);
    rafId = window.requestAnimationFrame(loop);
  }

  function syncMotion() {
    if (rafId !== null) {
      window.cancelAnimationFrame(rafId);
      rafId = null;
    }
    if (reducedMotionQuery.matches) renderFrame(false);
    else loop();
  }

  resize();
  syncMotion();
  window.addEventListener("resize", () => {
    resize();
    if (reducedMotionQuery.matches) renderFrame(false);
  });
  if (typeof reducedMotionQuery.addEventListener === "function") {
    reducedMotionQuery.addEventListener("change", syncMotion);
  }
}

/* -----------------------------------------
   3. Badges de estado Cloud & Gemini
   ----------------------------------------- */
function updateHudBadges() {
  const info = dataService.getInfo();
  const isCloud = info.mode === "firestore";

  dbStatusPill.classList.toggle("hud-pill--ok", isCloud);
  dbStatusPill.classList.toggle("hud-pill--warn", !isCloud);
  dbStatusText.textContent = isCloud
    ? `DB: Firestore (${info.projectId})`
    : "DB: Modo demo local";

  inboxEyebrow.textContent = isCloud
    ? `CLOUD FIRESTORE · ${info.collection.toUpperCase()}`
    : "REGISTRO LOCAL · MODO DEMO";

  formStorageNote.textContent = "";
  const icon = document.createElement("span");
  icon.setAttribute("aria-hidden", "true");
  icon.textContent = isCloud ? "☁️ " : "🔒 ";
  formStorageNote.appendChild(icon);
  formStorageNote.appendChild(
    document.createTextNode(
      isCloud
        ? `Sincronizando en vivo con Firebase Cloud Firestore (${info.projectId}).`
        : "Modo demo local activo. Conecta Firebase Firestore en Nube / IA para persistencia en la nube."
    )
  );

  const gemini = getGeminiSettings();
  if (gemini.apiKey) {
    aiStatusPill.className = "hud-pill hud-pill--ok";
    aiStatusText.textContent = `IA: Gemini Live (${gemini.model})`;
  } else {
    aiStatusPill.className = "hud-pill hud-pill--cyan";
    aiStatusText.textContent = "IA: S.A.N.T.A.-OS Local";
  }
}

/* -----------------------------------------
   4. Renderizado seguro del Archivo de Cartas
   ----------------------------------------- */
function getFilteredLetters() {
  const q = searchQuery.trim().toLowerCase();
  return allLetters.filter((letter) => {
    const matchesStatus = activeFilter === "todas" || letter.status === activeFilter;
    if (!matchesStatus) return false;
    if (!q) return true;
    return (
      letter.name.toLowerCase().includes(q) ||
      letter.country.toLowerCase().includes(q) ||
      letter.message.toLowerCase().includes(q) ||
      letter.trackingCode.toLowerCase().includes(q)
    );
  });
}

function renderLetters() {
  const total = allLetters.length;
  const recibidas = allLetters.filter((l) => l.status === "recibida").length;
  const enTaller = allLetters.filter((l) => l.status === "en_taller").length;
  const listas = allLetters.filter((l) => l.status === "lista").length;

  lettersCount.textContent = total === 1 ? "1 carta" : `${total} cartas`;
  statRecibida.textContent = String(recibidas);
  statTaller.textContent = String(enTaller);
  statLista.textContent = String(listas);

  exportJsonBtn.hidden = total === 0;
  clearAllBtn.hidden = total === 0;
  if (total === 0) clearConfirmBar.hidden = true;

  const filtered = getFilteredLetters();
  lettersList.textContent = "";

  if (filtered.length === 0) {
    emptyState.hidden = false;
    if (total === 0) {
      emptyStateTitle.textContent = "Sin transmisiones en cola";
      emptyStateText.textContent =
        "Envía tu primera carta cuántica o carga dos ejemplos para probar la administración del taller.";
      seedDemoBtn.hidden = false;
    } else {
      emptyStateTitle.textContent = "Sin coincidencias";
      emptyStateText.textContent = "Prueba con otro término de búsqueda o cambia el filtro de estado.";
      seedDemoBtn.hidden = true;
    }
    return;
  }

  emptyState.hidden = true;
  const fragment = document.createDocumentFragment();

  filtered.forEach((letter) => {
    const cat = getCategoryMeta(letter.category);

    const li = document.createElement("li");
    li.className = `letter-item${letter.priority === "estrella_polar" ? " letter-item--priority" : ""}`;

    const top = document.createElement("div");
    top.className = "letter-item__top";

    const senderWrap = document.createElement("div");
    const senderTitle = document.createElement("h3");
    senderTitle.className = "letter-item__sender";
    if (letter.priority === "estrella_polar") {
      const star = document.createElement("span");
      star.className = "priority-star";
      star.title = "Prioridad Estrella Polar";
      star.textContent = "★";
      senderTitle.appendChild(star);
    }
    senderTitle.appendChild(document.createTextNode(letter.name));

    const meta = document.createElement("div");
    meta.className = "letter-item__meta";
    const loc = document.createElement("span");
    loc.textContent = `📍 ${letter.country}`;
    const catChip = document.createElement("span");
    catChip.className = "cat-chip";
    catChip.textContent = `${cat.icon} ${cat.label}`;
    meta.appendChild(loc);
    meta.appendChild(catChip);

    senderWrap.appendChild(senderTitle);
    senderWrap.appendChild(meta);

    const delBtn = document.createElement("button");
    delBtn.type = "button";
    delBtn.className = "delete-letter-btn";
    delBtn.setAttribute("aria-label", `Eliminar carta de ${letter.name}`);
    delBtn.title = "Eliminar carta";
    delBtn.textContent = "×";
    delBtn.addEventListener("click", async () => {
      try {
        await dataService.deleteLetter(letter.id);
        showToast(`Carta ${letter.trackingCode} eliminada.`);
      } catch (err) {
        showToast(`No se pudo eliminar: ${err.message}`, true);
      }
    });

    top.appendChild(senderWrap);
    top.appendChild(delBtn);

    const body = document.createElement("p");
    body.className = "letter-item__body";
    body.textContent = letter.message;

    li.appendChild(top);
    li.appendChild(body);

    if (letter.santaReply) {
      const details = document.createElement("details");
      details.className = "santa-reply-details";
      const summary = document.createElement("summary");
      summary.textContent = `Ver respuesta de S.A.N.T.A.-OS · ${letter.assignedUnit}`;
      const replyP = document.createElement("p");
      replyP.textContent = letter.santaReply;
      details.appendChild(summary);
      details.appendChild(replyP);
      li.appendChild(details);
    }

    const footer = document.createElement("div");
    footer.className = "letter-item__footer";

    const codeSpan = document.createElement("span");
    codeSpan.className = "letter-item__code";
    codeSpan.textContent = `${letter.trackingCode} · ${formatTimestamp(letter.createdAt)}`;

    const statusSelect = document.createElement("select");
    statusSelect.className = `status-select status-select--${letter.status}`;
    statusSelect.setAttribute("aria-label", `Estado de la carta de ${letter.name}`);
    LETTER_STATUSES.forEach((status) => {
      const opt = document.createElement("option");
      opt.value = status.key;
      opt.textContent = status.shortLabel;
      opt.selected = status.key === letter.status;
      statusSelect.appendChild(opt);
    });
    statusSelect.addEventListener("change", async () => {
      const nextStatus = statusSelect.value;
      try {
        await dataService.updateStatus(letter.id, nextStatus);
        showToast(`Estado actualizado (${letter.trackingCode}).`);
      } catch (err) {
        showToast(`Error al actualizar estado: ${err.message}`, true);
      }
    });

    footer.appendChild(codeSpan);
    footer.appendChild(statusSelect);
    li.appendChild(footer);

    fragment.appendChild(li);
  });

  lettersList.appendChild(fragment);
}

/* -----------------------------------------
   5. Validación del formulario
   ----------------------------------------- */
function setFieldError(inputEl, errorEl, message) {
  if (message) {
    inputEl.setAttribute("aria-invalid", "true");
    errorEl.textContent = message;
    errorEl.hidden = false;
  } else {
    inputEl.removeAttribute("aria-invalid");
    errorEl.textContent = "";
    errorEl.hidden = true;
  }
}

function updateCharCounter() {
  const len = messageInput.value.length;
  charCounter.textContent = `${len} / ${MAX_MESSAGE_LENGTH}`;
  charCounter.classList.toggle("char-counter--limit", len >= MAX_MESSAGE_LENGTH - 40);
}

function validateForm() {
  const name = nameInput.value.trim();
  const country = countryInput.value.trim();
  const message = messageInput.value.trim();
  const category = categorySelect.value || "sorpresa";
  const priorityInput = santaForm.querySelector('input[name="priority"]:checked');
  const priority = priorityInput ? priorityInput.value : "normal";

  let firstInvalid = null;

  if (name.length < 2) {
    setFieldError(nameInput, nameError, "Escribe tu nombre para registrar tu identidad.");
    firstInvalid = firstInvalid || nameInput;
  } else {
    setFieldError(nameInput, nameError, "");
  }

  if (country.length < 2) {
    setFieldError(countryInput, countryError, "Indica tu país para trazar la ruta orbital.");
    firstInvalid = firstInvalid || countryInput;
  } else {
    setFieldError(countryInput, countryError, "");
  }

  if (message.length < 5) {
    setFieldError(messageInput, messageError, "Cuéntale a S.A.N.T.A.-OS tu deseo (mínimo 5 caracteres).");
    firstInvalid = firstInvalid || messageInput;
  } else {
    setFieldError(messageInput, messageError, "");
  }

  if (firstInvalid) {
    firstInvalid.focus();
    return null;
  }

  return { name, country, category, priority, message };
}

/* -----------------------------------------
   6. Flujo de envío + respuesta S.A.N.T.A.-OS
   ----------------------------------------- */
function clearActiveTimers() {
  activeTimers.forEach((id) => window.clearTimeout(id));
  activeTimers = [];
}

function showStage(stage) {
  composeStage.hidden = stage !== "compose";
  sendingStage.hidden = stage !== "sending";
  confirmationStage.hidden = stage !== "confirmation";
}

function appendLog(text) {
  const line = document.createElement("div");
  line.textContent = `> ${text}`;
  telemetryLog.appendChild(line);
}

function restartCapsuleAnimation() {
  if (!flyingCapsule) return;
  flyingCapsule.style.animation = "none";
  void flyingCapsule.offsetWidth;
  flyingCapsule.style.animation = "";
}

function waitMs(ms) {
  return new Promise((resolve) => {
    const id = window.setTimeout(resolve, ms);
    activeTimers.push(id);
  });
}

async function submitLetter(payload) {
  if (isSending) return;
  isSending = true;
  sendBtn.disabled = true;
  clearActiveTimers();
  telemetryLog.textContent = "";

  const trackingCode = generateTrackingCode();
  const fastMode = reducedMotionQuery.matches;
  const info = dataService.getInfo();
  const gemini = getGeminiSettings();

  showStage("sending");
  restartCapsuleAnimation();
  sendingProgress.style.width = "14%";
  sendingStatusText.textContent = "Encriptando carta con protocolo NPQ-TLS...";
  appendLog(`ID asignado: ${trackingCode}`);

  // Ejecutar generación de respuesta en paralelo con la animación
  const responsePromise = (async () => {
    if (gemini.apiKey) {
      try {
        return await generateGeminiSantaResponse(
          { ...payload, trackingCode },
          gemini.apiKey,
          gemini.model
        );
      } catch (err) {
        showToast("Gemini API no disponible; se usó el motor local de S.A.N.T.A.-OS.", true);
        console.warn("Fallback a motor local S.A.N.T.A.-OS:", err);
      }
    }
    return generateLocalSantaResponse({ ...payload, trackingCode });
  })();

  await waitMs(fastMode ? 80 : 650);
  sendingProgress.style.width = "48%";
  sendingStatusText.textContent = `Enrutando señal desde ${payload.country} por auroras boreales...`;
  appendLog(`Nodo origen: ${payload.country} · OK`);

  const santaResult = await responsePromise;

  await waitMs(fastMode ? 80 : 750);
  sendingProgress.style.width = "78%";
  sendingStatusText.textContent =
    info.mode === "firestore"
      ? "Guardando carta en Firebase Cloud Firestore..."
      : "Registrando carta en el archivo local...";
  appendLog(`Motor IA: ${santaResult.engineLabel}`);

  let savedLetter = null;
  try {
    savedLetter = await dataService.createLetter({
      ...payload,
      trackingCode,
      santaReply: santaResult.text,
      santaEngine: santaResult.engine,
      assignedUnit: santaResult.assignedUnit,
      sledBay: santaResult.sledBay,
      etaWindow: santaResult.etaWindow,
    });
    appendLog(
      info.mode === "firestore"
        ? `Firestore sync: doc/${savedLetter.id.slice(0, 8)}... OK`
        : "Almacenamiento local: OK"
    );
  } catch (err) {
    showToast(`No se pudo guardar en la nube: ${err.message}`, true);
    appendLog("ERROR al guardar en la base de datos.");
    isSending = false;
    sendBtn.disabled = false;
    showStage("compose");
    return;
  }

  sendingProgress.style.width = "100%";
  await waitMs(fastMode ? 80 : 620);

  confirmationEngineTag.textContent = `RESPUESTA OFICIAL · ${santaResult.engineLabel.toUpperCase()}`;
  santaGreeting.textContent = `¡Ho, ho, hertz, ${savedLetter.name}!`;
  santaMessage.textContent = santaResult.text;
  metaUnit.textContent = santaResult.assignedUnit;
  metaBay.textContent = santaResult.sledBay;
  metaEta.textContent = santaResult.etaWindow;
  confirmedExcerpt.textContent = `“${savedLetter.message}”`;
  confirmationStamp.textContent = `Sello ${savedLetter.trackingCode}`;
  confirmationDbBadge.textContent =
    info.mode === "firestore"
      ? "☁️ Guardada en Cloud Firestore"
      : "💾 Guardada en Demo Local";

  lastReceiptText = [
    `🎄 Comprobante Oficial — El Buzón de Santa (S.A.N.T.A.-OS)`,
    `Código: ${savedLetter.trackingCode}`,
    `Remitente: ${savedLetter.name} (${savedLetter.country})`,
    `Módulo: ${santaResult.assignedUnit} | Bahía: ${santaResult.sledBay}`,
    `Almacenamiento: ${info.providerName}`,
    ``,
    `Respuesta de S.A.N.T.A.-OS:`,
    santaResult.text,
  ].join("\n");

  showStage("confirmation");
  isSending = false;
  sendBtn.disabled = false;
}

/* -----------------------------------------
   7. Modales y configuración de Nube / IA
   ----------------------------------------- */
function openModal(modalEl) {
  modalEl.hidden = false;
  const focusable = modalEl.querySelector("button, textarea, input");
  if (focusable) focusable.focus();
}

function closeModal(modalEl) {
  modalEl.hidden = true;
}

async function connectDataService() {
  const info = await dataService.init();
  updateHudBadges();

  if (info.lastError) {
    showToast(`Aviso de Firebase: ${info.lastError}`, true);
  }

  dataService.subscribe(
    (letters) => {
      allLetters = letters;
      renderLetters();
    },
    (error) => {
      showToast(`Error leyendo Firestore: ${error?.message || "Verifica reglas"}`, true);
    }
  );
}

/* -----------------------------------------
   8. Eventos
   ----------------------------------------- */
[
  [nameInput, nameError],
  [countryInput, countryError],
  [messageInput, messageError],
].forEach(([inputEl, errorEl]) => {
  inputEl.addEventListener("input", () => {
    if (inputEl.getAttribute("aria-invalid") === "true") {
      setFieldError(inputEl, errorEl, "");
    }
  });
});

messageInput.addEventListener("input", updateCharCounter);

santaForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const payload = validateForm();
  if (!payload) return;
  submitLetter(payload);
});

copyReceiptBtn.addEventListener("click", () => {
  if (lastReceiptText) {
    copyToClipboard(lastReceiptText, "Comprobante copiado al portapapeles.");
  }
});

writeAnotherBtn.addEventListener("click", () => {
  clearActiveTimers();
  isSending = false;
  sendBtn.disabled = false;
  santaForm.reset();
  updateCharCounter();
  setFieldError(nameInput, nameError, "");
  setFieldError(countryInput, countryError, "");
  setFieldError(messageInput, messageError, "");
  showStage("compose");
  nameInput.focus();
});

searchInput.addEventListener("input", () => {
  searchQuery = searchInput.value;
  renderLetters();
});

filterChips.forEach((chip) => {
  chip.addEventListener("click", () => {
    activeFilter = chip.dataset.filter || "todas";
    filterChips.forEach((btn) => {
      const selected = btn === chip;
      btn.classList.toggle("is-active", selected);
      btn.setAttribute("aria-selected", String(selected));
    });
    renderLetters();
  });
});

exportJsonBtn.addEventListener("click", () => {
  const blob = new Blob([JSON.stringify(allLetters, null, 2)], {
    type: "application/json;charset=utf-8",
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `cartas-santa-os-${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  URL.revokeObjectURL(url);
  showToast("Archivo JSON exportado.");
});

clearAllBtn.addEventListener("click", () => {
  clearConfirmBar.hidden = !clearConfirmBar.hidden;
});

cancelClearBtn.addEventListener("click", () => {
  clearConfirmBar.hidden = true;
});

confirmClearBtn.addEventListener("click", async () => {
  try {
    await dataService.clearAll(allLetters.map((l) => l.id));
    clearConfirmBar.hidden = true;
    showToast("Registro vaciado.");
  } catch (err) {
    showToast(`No se pudo vaciar: ${err.message}`, true);
  }
});

seedDemoBtn.addEventListener("click", async () => {
  const samples = [
    {
      name: "Sofía Vega",
      country: "Colombia",
      category: "tecnologia",
      priority: "estrella_polar",
      message: "Quiero construir mi primer robot navideño con sensores de luces y aprender a programar IA con Gemini.",
    },
    {
      name: "Mateo Rivera",
      country: "México",
      category: "familia",
      priority: "normal",
      message: "Mi deseo es reunir a toda mi familia para compartir historias y ver las luces de diciembre juntos.",
    },
  ];

  try {
    for (const sample of samples) {
      const trackingCode = generateTrackingCode();
      const reply = generateLocalSantaResponse({ ...sample, trackingCode });
      await dataService.createLetter({
        ...sample,
        trackingCode,
        santaReply: reply.text,
        santaEngine: reply.engine,
        assignedUnit: reply.assignedUnit,
        sledBay: reply.sledBay,
        etaWindow: reply.etaWindow,
      });
    }
    showToast("Se cargaron 2 cartas de ejemplo.");
  } catch (err) {
    showToast(`Error cargando ejemplos: ${err.message}`, true);
  }
});

// Modales
openPromptBtn.addEventListener("click", () => openModal(promptModal));
openConfigBtn.addEventListener("click", () => {
  const storedOverride = getStoredFirebaseOverride();
  firebaseJsonInput.value = storedOverride ? JSON.stringify(storedOverride, null, 2) : "";
  firebaseConfigStatus.textContent = "";

  const gemini = getGeminiSettings();
  geminiKeyInput.value = gemini.apiKey;
  geminiModelInput.value = gemini.model;
  geminiConfigStatus.textContent = "";

  openModal(configModal);
});

document.querySelectorAll("[data-close-modal]").forEach((btn) => {
  btn.addEventListener("click", () => {
    const target = document.getElementById(btn.dataset.closeModal);
    if (target) closeModal(target);
  });
});

[promptModal, configModal].forEach((modal) => {
  modal.addEventListener("click", (event) => {
    if (event.target === modal) closeModal(modal);
  });
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape") {
    closeModal(promptModal);
    closeModal(configModal);
  }
});

copyPromptBtn.addEventListener("click", () => {
  copyToClipboard(SANTA_SYSTEM_PROMPT, "System Prompt copiado.");
});

saveFirebaseBtn.addEventListener("click", async () => {
  const raw = firebaseJsonInput.value.trim();
  if (!raw) {
    firebaseConfigStatus.textContent = "Pega un objeto JSON válido.";
    return;
  }
  try {
    const parsed = JSON.parse(raw);
    if (!parsed.apiKey || !parsed.projectId || !parsed.appId || !parsed.authDomain) {
      firebaseConfigStatus.textContent = "Faltan campos: apiKey, authDomain, projectId o appId.";
      return;
    }
    saveFirebaseOverride(parsed);
    await connectDataService();
    const info = dataService.getInfo();
    firebaseConfigStatus.textContent =
      info.mode === "firestore" ? `✓ Conectado a ${info.projectId}` : "⚠ No se pudo conectar.";
    showToast(
      info.mode === "firestore"
        ? `Cloud Firestore conectado (${info.projectId}).`
        : "Revisa la configuración de Firebase.",
      info.mode !== "firestore"
    );
  } catch {
    firebaseConfigStatus.textContent = "JSON inválido. Asegúrate de usar comillas dobles.";
  }
});

resetFirebaseBtn.addEventListener("click", async () => {
  saveFirebaseOverride(null);
  firebaseJsonInput.value = "";
  await connectDataService();
  firebaseConfigStatus.textContent = "Modo demo local restaurado.";
  showToast("Modo demo local activado.");
});

saveGeminiBtn.addEventListener("click", () => {
  const key = geminiKeyInput.value.trim();
  const model = geminiModelInput.value.trim() || SANTA_META.defaultGeminiModel;
  try {
    if (key) window.localStorage.setItem(GEMINI_KEY_STORAGE, key);
    else window.localStorage.removeItem(GEMINI_KEY_STORAGE);
    window.localStorage.setItem(GEMINI_MODEL_STORAGE, model);
    updateHudBadges();
    geminiConfigStatus.textContent = key ? "✓ Gemini Live activo en este navegador." : "Motor local activo.";
    showToast(key ? "Gemini API configurada localmente." : "Se restauró el motor local.");
  } catch {
    geminiConfigStatus.textContent = "No se pudo guardar en localStorage.";
  }
});

clearGeminiBtn.addEventListener("click", () => {
  try {
    window.localStorage.removeItem(GEMINI_KEY_STORAGE);
    geminiKeyInput.value = "";
    updateHudBadges();
    geminiConfigStatus.textContent = "Key eliminada.";
    showToast("Gemini API key eliminada del navegador.");
  } catch {
    // Ignorar
  }
});

// Inicialización
systemPromptPre.textContent = SANTA_SYSTEM_PROMPT;
updateClock();
window.setInterval(updateClock, 1000);
initCyberSnowfall();
updateCharCounter();
connectDataService();
