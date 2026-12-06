import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';

// Replace with your values: Firebase console > Project settings > Your apps > Web app
export const firebaseConfig = {
  apiKey: "AIzaSyDSx_OTFVSkXlGA40hxln7N7CRNL-wF4Yc",
  authDomain: "budget-tracker-d8126.firebaseapp.com",
  databaseURL: "https://budget-tracker-d8126-default-rtdb.firebaseio.com/",
  projectId: "budget-tracker-d8126",
  storageBucket: "budget-tracker-d8126.firebasestorage.app",
  messagingSenderId: "140446596941",
  appId: "1:140446596941:web:75750bb33c924d9b218104",
  measurementId: "G-DH77F8C6WQ"
};

export const firebaseApp = initializeApp(firebaseConfig);
export const firebaseAuth = getAuth(firebaseApp);
export const databaseURL = firebaseConfig.databaseURL;
