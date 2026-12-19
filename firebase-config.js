/**
 * Configuración de Firebase Cloud Firestore para El Buzón de Santa.
 *
 * INSTRUCCIONES:
 * 1. Crea un proyecto en https://console.firebase.google.com/
 * 2. Activa "Firestore Database" (modo producción + reglas de firestore.rules).
 * 3. Registra una App Web (</>) y copia aquí tu objeto `firebaseConfig`.
 * 4. Mientras estos valores sean marcadores de ejemplo, la app funcionará
 *    automáticamente en modo demo local (localStorage) sin errores.
 *
 * Nota de seguridad: los campos web de Firebase identifican tu proyecto,
 * no son secretos privados. Protege siempre tus datos con `firestore.rules`.
 */

export const FIRESTORE_COLLECTION = "cartas_santa";

export const FIREBASE_CONFIG = {
  apiKey: "TU_FIREBASE_API_KEY",
  authDomain: "tu-proyecto.firebaseapp.com",
  projectId: "tu-proyecto-id",
  storageBucket: "tu-proyecto.firebasestorage.app",
  messagingSenderId: "000000000000",
  appId: "1:000000000000:web:tu-app-id",
};

export function isFirebaseConfigValid(config) {
  if (!config || typeof config !== "object") return false;
  const required = ["apiKey", "authDomain", "projectId", "appId"];
  return required.every((key) => {
    const val = config[key];
    return (
      typeof val === "string" &&
      val.trim().length > 6 &&
      !val.includes("TU_FIREBASE") &&
      !val.includes("tu-proyecto") &&
      !val.includes("000000000000") &&
      !val.includes("tu-app-id")
    );
  });
}
