import { initializeApp } from "firebase/app";
import { getAuth, GoogleAuthProvider } from "firebase/auth";
const firebaseConfig = {
  
  apiKey: import.meta.env.VITE_FIREBASE_APIKEY,
  authDomain: "examnotes-b9a3f.firebaseapp.com",
  projectId: "examnotes-b9a3f",
  messagingSenderId: "810189679686",
  appId: "1:810189679686:web:ffe85fecb5d72f07436e47",
};

const app = initializeApp(firebaseConfig);

const auth = getAuth(app);
const provider = new GoogleAuthProvider();
export { auth, provider};
