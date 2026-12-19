export const FIRESTORE_COLLECTION = "cartas_santa";

export const FIREBASE_CONFIG = {
  apiKey: "AIzaSyAfphe2HCYcncO2eaS4OUIdM_hShgnhkwc",
  authDomain: "gdp-event-txb5um.firebaseapp.com",
  projectId: "gdp-event-txb5um",
  storageBucket: "gdp-event-txb5um.firebasestorage.app",
  messagingSenderId: "32434702148",
  appId: "1:32434702148:web:ced79d99956524408e3911",
  measurementId: "G-CCZTQE1C45"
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
      !val.includes("00000000000") &&
      !val.includes("tu-app-id")
    );
  });
}
