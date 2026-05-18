import { initializeApp } from 'firebase/app';
import { getFirestore } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: "AIzaSyANLIUIUDYKN7HafpZQPi3dwL5gtTFG0nw",
  authDomain: "aqua-crm-a1ce0.firebaseapp.com",
  projectId: "aqua-crm-a1ce0",
  storageBucket: "aqua-crm-a1ce0.firebasestorage.app",
  messagingSenderId: "755811674861",
  appId: "1:755811674861:web:2e5fe8f3b2e6c8187ebae4"
};

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);
