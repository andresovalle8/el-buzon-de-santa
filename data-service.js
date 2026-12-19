/**
 * Capa de persistencia en la nube (Firebase Cloud Firestore)
 * con fallback transparente a localStorage para pruebas locales.
 */

import {
  FIREBASE_CONFIG,
  FIRESTORE_COLLECTION,
  isFirebaseConfigValid,
} from "./firebase-config.js";

const LOCAL_STORAGE_KEY = "el_buzon_de_santa_cartas_v2";
const LEGACY_STORAGE_KEY = "el_buzon_de_santa_cartas_v1";
const OVERRIDE_CONFIG_KEY = "santa_os_firebase_config_override";
const MAX_LOCAL_LETTERS = 100;

const FIREBASE_SDK_VERSION = "11.0.2";

export const LETTER_STATUSES = [
  { key: "recibida", label: "Recibida", shortLabel: "Recibida" },
  { key: "en_taller", label: "En Taller Cuántico", shortLabel: "En taller" },
  { key: "lista", label: "Lista para Trineo", shortLabel: "Lista" },
];

export function getStatusMeta(statusKey) {
  return LETTER_STATUSES.find((s) => s.key === statusKey) || LETTER_STATUSES[0];
}

export function getStoredFirebaseOverride() {
  try {
    const raw = window.localStorage.getItem(OVERRIDE_CONFIG_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return isFirebaseConfigValid(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

export function saveFirebaseOverride(config) {
  if (!config) {
    window.localStorage.removeItem(OVERRIDE_CONFIG_KEY);
    return;
  }
  window.localStorage.setItem(OVERRIDE_CONFIG_KEY, JSON.stringify(config));
}

export function resolveActiveFirebaseConfig() {
  const override = getStoredFirebaseOverride();
  if (override) {
    return { config: override, source: "browser-override" };
  }
  if (isFirebaseConfigValid(FIREBASE_CONFIG)) {
    return { config: FIREBASE_CONFIG, source: "firebase-config-file" };
  }
  return { config: null, source: "local-demo" };
}

function normalizeLetter(id, raw) {
  const createdAt =
    raw?.createdAt && typeof raw.createdAt.toDate === "function"
      ? raw.createdAt.toDate().toISOString()
      : typeof raw?.createdAt === "string"
        ? raw.createdAt
        : new Date().toISOString();

  return {
    id: String(id),
    name: String(raw?.name || "Anónimo"),
    country: String(raw?.country || "Planeta Tierra"),
    category: String(raw?.category || "sorpresa"),
    priority: raw?.priority === "estrella_polar" ? "estrella_polar" : "normal",
    message: String(raw?.message || ""),
    trackingCode: String(raw?.trackingCode || "NPQ-2026-0000"),
    status: LETTER_STATUSES.some((s) => s.key === raw?.status) ? raw.status : "recibida",
    santaReply: typeof raw?.santaReply === "string" ? raw.santaReply : "",
    santaEngine: typeof raw?.santaEngine === "string" ? raw.santaEngine : "local-santa-os",
    assignedUnit: typeof raw?.assignedUnit === "string" ? raw.assignedUnit : "Estación Orbital Polo Norte",
    sledBay: typeof raw?.sledBay === "string" ? raw.sledBay : "Núcleo Polar 01",
    etaWindow: typeof raw?.etaWindow === "string" ? raw.etaWindow : "25 Dic 00:00–04:30",
    createdAt,
  };
}

function readLocalLetters() {
  try {
    const raw = window.localStorage.getItem(LOCAL_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        return parsed.map((item) => normalizeLetter(item.id || `${Date.now()}`, item));
      }
    }

    // Migración automática de cartas v1 (actividad previa)
    const legacyRaw = window.localStorage.getItem(LEGACY_STORAGE_KEY);
    if (legacyRaw) {
      const legacyParsed = JSON.parse(legacyRaw);
      if (Array.isArray(legacyParsed) && legacyParsed.length > 0) {
        const migrated = legacyParsed.map((item) =>
          normalizeLetter(item.id || `legacy-${Date.now()}`, {
            ...item,
            category: "sorpresa",
            status: "recibida",
            santaReply:
              "Carta migrada desde el buzón clásico de la entrega anterior al archivo cuántico de S.A.N.T.A.-OS.",
          })
        );
        writeLocalLetters(migrated);
        return migrated;
      }
    }
  } catch {
    // Ignorar errores de almacenamiento
  }
  return [];
}

function writeLocalLetters(letters) {
  try {
    window.localStorage.setItem(
      LOCAL_STORAGE_KEY,
      JSON.stringify(letters.slice(0, MAX_LOCAL_LETTERS))
    );
    return true;
  } catch {
    return false;
  }
}

export class SantaDataService {
  constructor() {
    this.mode = "local"; // "firestore" | "local"
    this.configSource = "local-demo";
    this.projectId = null;
    this.lastError = null;
    this.db = null;
    this.fs = null;
    this.unsubscribeFn = null;
    this.localListeners = new Set();
  }

  async init() {
    this.teardown();
    this.lastError = null;

    const resolved = resolveActiveFirebaseConfig();
    this.configSource = resolved.source;

    if (!resolved.config) {
      this.mode = "local";
      this.projectId = null;
      return this.getInfo();
    }

    try {
      const [appMod, fsMod] = await Promise.all([
        import(`https://www.gstatic.com/firebasejs/${FIREBASE_SDK_VERSION}/firebase-app.js`),
        import(`https://www.gstatic.com/firebasejs/${FIREBASE_SDK_VERSION}/firebase-firestore.js`),
      ]);

      const appName = `santa-buzon-${resolved.config.projectId}`;
      const existingApps = appMod.getApps();
      const app =
        existingApps.find((candidate) => candidate.name === appName) ||
        appMod.initializeApp(resolved.config, appName);

      this.db = fsMod.getFirestore(app);
      this.fs = fsMod;
      this.mode = "firestore";
      this.projectId = resolved.config.projectId;
    } catch (err) {
      this.mode = "local";
      this.projectId = null;
      this.lastError =
        err instanceof Error ? err.message : "No se pudo inicializar Firebase Firestore.";
    }

    return this.getInfo();
  }

  getInfo() {
    return {
      mode: this.mode,
      providerName: this.mode === "firestore" ? "Cloud Firestore" : "Demo Local (localStorage)",
      collection: FIRESTORE_COLLECTION,
      projectId: this.projectId,
      configSource: this.configSource,
      lastError: this.lastError,
    };
  }

  teardown() {
    if (typeof this.unsubscribeFn === "function") {
      this.unsubscribeFn();
      this.unsubscribeFn = null;
    }
  }

  subscribe(onLetters, onError) {
    this.teardown();

    if (this.mode === "firestore" && this.db && this.fs) {
      const { collection, query, orderBy, limit, onSnapshot } = this.fs;
      const lettersQuery = query(
        collection(this.db, FIRESTORE_COLLECTION),
        orderBy("createdAt", "desc"),
        limit(100)
      );

      this.unsubscribeFn = onSnapshot(
        lettersQuery,
        (snapshot) => {
          const letters = snapshot.docs.map((docSnap) =>
            normalizeLetter(docSnap.id, docSnap.data())
          );
          onLetters(letters);
        },
        (error) => {
          this.lastError = error?.message || "Error leyendo Firestore";
          if (typeof onError === "function") {
            onError(error);
          }
        }
      );

      return this.unsubscribeFn;
    }

    const listener = () => {
      onLetters(readLocalLetters());
    };
    this.localListeners.add(listener);
    listener();

    this.unsubscribeFn = () => {
      this.localListeners.delete(listener);
    };
    return this.unsubscribeFn;
  }

  notifyLocal() {
    const letters = readLocalLetters();
    this.localListeners.forEach((fn) => fn(letters));
  }

  async createLetter(payload) {
    const cleanData = {
      name: payload.name.trim(),
      country: payload.country.trim(),
      category: payload.category || "sorpresa",
      priority: payload.priority === "estrella_polar" ? "estrella_polar" : "normal",
      message: payload.message.trim(),
      trackingCode: payload.trackingCode,
      status: "recibida",
      santaReply: payload.santaReply || "",
      santaEngine: payload.santaEngine || "local-santa-os",
      assignedUnit: payload.assignedUnit || "Estación Orbital Polo Norte",
      sledBay: payload.sledBay || "Núcleo Polar 01",
      etaWindow: payload.etaWindow || "25 Dic 00:00–04:30",
    };

    if (this.mode === "firestore" && this.db && this.fs) {
      const { collection, addDoc, serverTimestamp } = this.fs;
      const ref = await addDoc(collection(this.db, FIRESTORE_COLLECTION), {
        ...cleanData,
        createdAt: serverTimestamp(),
      });
      return normalizeLetter(ref.id, {
        ...cleanData,
        createdAt: new Date().toISOString(),
      });
    }

    const newLetter = normalizeLetter(
      `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      {
        ...cleanData,
        createdAt: new Date().toISOString(),
      }
    );
    const existing = readLocalLetters();
    writeLocalLetters([newLetter, ...existing]);
    this.notifyLocal();
    return newLetter;
  }

  async updateStatus(id, nextStatus) {
    const valid = LETTER_STATUSES.some((s) => s.key === nextStatus);
    if (!valid) return;

    if (this.mode === "firestore" && this.db && this.fs) {
      const { doc, updateDoc } = this.fs;
      await updateDoc(doc(this.db, FIRESTORE_COLLECTION, id), {
        status: nextStatus,
      });
      return;
    }

    const updated = readLocalLetters().map((item) =>
      item.id === id ? { ...item, status: nextStatus } : item
    );
    writeLocalLetters(updated);
    this.notifyLocal();
  }

  async deleteLetter(id) {
    if (this.mode === "firestore" && this.db && this.fs) {
      const { doc, deleteDoc } = this.fs;
      await deleteDoc(doc(this.db, FIRESTORE_COLLECTION, id));
      return;
    }

    const updated = readLocalLetters().filter((item) => item.id !== id);
    writeLocalLetters(updated);
    this.notifyLocal();
  }

  async clearAll(currentIds = []) {
    if (this.mode === "firestore" && this.db && this.fs) {
      const { doc, writeBatch } = this.fs;
      const batch = writeBatch(this.db);
      currentIds.forEach((id) => {
        batch.delete(doc(this.db, FIRESTORE_COLLECTION, id));
      });
      await batch.commit();
      return;
    }

    window.localStorage.removeItem(LOCAL_STORAGE_KEY);
    this.notifyLocal();
  }

  async getAllLetters() {
    if (this.mode === "firestore" && this.db && this.fs) {
      const { collection, query, orderBy, limit, getDocs } = this.fs;
      const q = query(
        collection(this.db, FIRESTORE_COLLECTION),
        orderBy("createdAt", "desc"),
        limit(100)
      );
      const snap = await getDocs(q);
      return snap.docs.map((docSnap) => normalizeLetter(docSnap.id, docSnap.data()));
    }
    return readLocalLetters();
  }
}
