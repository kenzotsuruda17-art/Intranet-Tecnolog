// Import and configure the Firebase SDK
// These scripts are not available in the global scope, so we need to import them.
importScripts('https://www.gstatic.com/firebasejs/9.22.1/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/9.22.1/firebase-messaging-compat.js');

// Substitua pelas suas credenciais do Firebase
const firebaseConfig = {
  apiKey: "AIzaSyBc0N7nvq7G5bksBOrJsu3Ko3yQkOchKwI",
  authDomain: "intranet-tecnolog.firebaseapp.com",
  projectId: "intranet-tecnolog",
  storageBucket: "intranet-tecnolog.firebasestorage.app",
  messagingSenderId: "477158062461",
  appId: "1:477158062461:web:dd1e10b78c42e76727f414",
  measurementId: "G-4X93FR8YED"
};

firebase.initializeApp(firebaseConfig);

const messaging = firebase.messaging();

// Optional:
// If you want to receive messages while your app is in the background,
// you can add a listener for the `backgroundMessage` event.
messaging.onBackgroundMessage((payload) => {
  console.log('[firebase-messaging-sw.js] Received background message ', payload);
  // Customize notification here
  const notificationTitle = payload.notification.title;
  const notificationOptions = {
    body: payload.notification.body,
    icon: '/logo.svg' // Use um ícone adequado para suas notificações
  };

  self.registration.showNotification(notificationTitle, notificationOptions);
});