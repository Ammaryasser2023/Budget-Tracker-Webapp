import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { firebaseAuth } from './firebase.config';

// Only logged-in users
export const authGuard: CanActivateFn = async () => {
  const router = inject(Router);
  await firebaseAuth.authStateReady();
  return firebaseAuth.currentUser ? true : router.parseUrl('/login');
};

// Only visitors (login and register)
export const guestGuard: CanActivateFn = async () => {
  const router = inject(Router);
  await firebaseAuth.authStateReady();
  return firebaseAuth.currentUser ? router.parseUrl('/dashboard') : true;
};
