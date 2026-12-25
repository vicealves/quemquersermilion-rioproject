import { initializeApp, setLogLevel } from 'firebase/app';
import { initializeAppCheck, ReCaptchaEnterpriseProvider } from 'firebase/app-check';
import { connectAuthEmulator, getAuth } from 'firebase/auth';
import { connectFirestoreEmulator, getFirestore } from 'firebase/firestore/lite';

/** Estes valores identificam o projeto e são públicos. Quem protege os dados é o firestore.rules. */
const app = initializeApp({
  apiKey: 'AIzaSyB4nvfBQMmAsOjce4P72v3g3vtL8uHVLf4',
  authDomain: 'debaixo-da-lingua.firebaseapp.com',
  projectId: 'debaixo-da-lingua',
  storageBucket: 'debaixo-da-lingua.firebasestorage.app',
  messagingSenderId: '399504473846',
  appId: '1:399504473846:web:73d0b13ca2ff973c9136d7',
  // Sem measurementId: o jogo não usa o Google Analytics.
});

// No site publicado, o Firebase não escreve na consola do browser.
if (!import.meta.env.DEV) setLogLevel('silent');

/** Chave pública do reCAPTCHA Enterprise. Vazia: o App Check está desligado e nada vai para o reCAPTCHA. Ver «Segurança» no README. */
const APP_CHECK_KEY: string = '';
if (APP_CHECK_KEY) initializeAppCheck(app, { provider: new ReCaptchaEnterpriseProvider(APP_CHECK_KEY), isTokenAutoRefreshEnabled: true });

/** A sessão fica guardada no browser (IndexedDB) e sobrevive a refrescar e a fechar. */
export const auth = getAuth(app);
auth.languageCode = 'pt-PT';

/** Versão «lite»: só lê e escreve quando se pede, sem ligação aberta. */
export const db = getFirestore(app);

// Só nos testes: VITE_EMULATOR=1 usa os emuladores do Firebase neste computador.
if (import.meta.env.DEV && import.meta.env.VITE_EMULATOR) {
  connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true });
  connectFirestoreEmulator(db, '127.0.0.1', 8085);
}
