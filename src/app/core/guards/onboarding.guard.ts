import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { DbService } from '../db/db.service';

export const requireProfileGuard: CanActivateFn = async () => {
  const db = inject(DbService);
  const router = inject(Router);
  const profile = await db.getProfile();
  if (!profile) {
    router.navigateByUrl('/onboarding');
    return false;
  }
  return true;
};

export const redirectIfProfileGuard: CanActivateFn = async () => {
  const db = inject(DbService);
  const router = inject(Router);
  const profile = await db.getProfile();
  if (profile) {
    router.navigateByUrl('/month');
    return false;
  }
  return true;
};
