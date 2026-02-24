import { initializeApp } from "firebase/app";
import { getAnalytics } from "firebase/analytics";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";
import { getStorage } from "firebase/storage";
import { initializeAppCheck, ReCaptchaV3Provider } from "firebase/app-check";

// Suas credenciais do Firebase
const firebaseConfig = {
  apiKey: "AIzaSyBc0N7nvq7G5bksBOrJsu3Ko3yQkOchKwI",
  authDomain: "intranet-tecnolog.firebaseapp.com",
  projectId: "intranet-tecnolog",
  storageBucket: "intranet-tecnolog.firebasestorage.app",
  messagingSenderId: "477158062461",
  appId: "1:477158062461:web:dd1e10b78c42e76727f414",
  measurementId: "G-4X93FR8YED"
};

// Inicializa o Firebase
const app = initializeApp(firebaseConfig);

// SECURITY FIX: App Check temporariamente desabilitado
// MOTIVO: Erro 403 - "Requests throttled due to 403 error"
// TODO: Configurar App Check corretamente no Firebase Console
// const appCheck = initializeAppCheck(app, {
//   provider: new ReCaptchaV3Provider('6LcvaPMrAAAAAPT126HKpqVrA50MeMFdL4FYYQ1s'),
//   isTokenAutoRefreshEnabled: true
// });

// Debug mode para desenvolvimento (REMOVER EM PRODUÇÃO)
// if (import.meta.env.DEV) {
//   // @ts-ignore
//   self.FIREBASE_APPCHECK_DEBUG_TOKEN = import.meta.env.VITE_APPCHECK_DEBUG_TOKEN || true;
//   console.log("App Check: Debug mode ativado");
// }

const appCheck = null; // Temporariamente desabilitado

// Exporta o app para uso em getFunctions (necessário para Cloud Functions)
export { app, appCheck };

// Inicializa os serviços do Firebase
export const analytics = getAnalytics(app);
export const auth = getAuth(app);
export const db = getFirestore(app);
export const storage = getStorage(app);

export default app;