import { Injectable, signal } from '@angular/core';
import {
  User,
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut,
  updateProfile,
} from 'firebase/auth';
import { firebaseAuth } from './firebase.config';

@Injectable({ providedIn: 'root' })
export class AuthService {
  readonly user = signal<User | null>(null);

  constructor() {
    onAuthStateChanged(firebaseAuth, (user) => this.user.set(user));
  }

  async register(name: string, email: string, password: string) {
    const { user } = await createUserWithEmailAndPassword(firebaseAuth, email, password);
    await updateProfile(user, { displayName: name });
  }

  async login(email: string, password: string) {
    await signInWithEmailAndPassword(firebaseAuth, email, password);
  }

  logout() {
    return signOut(firebaseAuth);
  }

  errorMessage(error: unknown): string {
    switch ((error as { code?: string }).code) {
      case 'auth/invalid-credential':
        return 'Wrong email or password.';
      case 'auth/email-already-in-use':
        return 'This email is already registered.';
      case 'auth/weak-password':
        return 'Choose a stronger password.';
      case 'auth/network-request-failed':
        return 'Check your internet connection.';
      default:
        return 'Something went wrong. Please try again.';
    }
  }
}
