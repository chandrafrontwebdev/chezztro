import { initializeApp } from 'firebase/app'
import { getAuth, GoogleAuthProvider } from 'firebase/auth'
import { getFirestore } from 'firebase/firestore'

const firebaseConfig = {
  apiKey: 'AIzaSyDveoJJcW-OFQUZwBBN8Q-ibXZtnwVXNS0',
  authDomain: 'chezztro.firebaseapp.com',
  projectId: 'chezztro',
  storageBucket: 'chezztro.firebasestorage.app',
  messagingSenderId: '829476802801',
  appId: '1:829476802801:web:75513643c3e8f21264d950',
}

const app = initializeApp(firebaseConfig)

export const auth = getAuth(app)
export const googleProvider = new GoogleAuthProvider()
export const db = getFirestore(app)
