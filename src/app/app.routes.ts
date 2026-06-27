import { Routes } from '@angular/router';
import { requireProfileGuard, redirectIfProfileGuard } from './core/guards/onboarding.guard';

export const routes: Routes = [
  {
    path: 'onboarding',
    canActivate: [redirectIfProfileGuard],
    loadComponent: () => import('./features/onboarding/onboarding.component').then(m => m.OnboardingComponent),
  },
  {
    path: '',
    canActivate: [requireProfileGuard],
    loadComponent: () => import('./features/shell/shell.component').then(m => m.ShellComponent),
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'month' },
      { path: 'month', loadComponent: () => import('./features/month/month.component').then(m => m.MonthComponent) },
      { path: 'day/:date', loadComponent: () => import('./features/day-detail/day-detail.component').then(m => m.DayDetailComponent) },
      { path: 'exercises', loadComponent: () => import('./features/exercises/exercises.component').then(m => m.ExercisesComponent) },
      { path: 'supplements', loadComponent: () => import('./features/supplements/supplements.component').then(m => m.SupplementsComponent) },
      { path: 'progress', loadComponent: () => import('./features/progress/progress.component').then(m => m.ProgressComponent) },
      { path: 'coach', loadComponent: () => import('./features/coach/coach.component').then(m => m.CoachComponent) },
      { path: 'profile', loadComponent: () => import('./features/profile/profile.component').then(m => m.ProfileComponent) },
    ],
  },
  { path: '**', redirectTo: '' },
];
