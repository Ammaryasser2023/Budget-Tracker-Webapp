import { Routes } from '@angular/router';
import { authGuard, guestGuard } from './core/auth.guard';
import { Dashboard } from './pages/dashboard/dashboard';
import { Login } from './pages/login/login';
import { Register } from './pages/register/register';
import { Expenses } from './pages/expenses/expenses';
import { IncomePage } from './pages/income/income';
import { GoalsPage } from './pages/goals/goals';
import { BudgetsPage } from './pages/budgets/budgets';
import { ReportsPage } from './pages/reports/reports';

export const routes: Routes = [
  { path: 'login', component: Login, canActivate: [guestGuard] },
  { path: 'register', component: Register, canActivate: [guestGuard] },
  { path: 'dashboard', component: Dashboard, canActivate: [authGuard] },
  { path: 'expenses', component: Expenses, canActivate: [authGuard] },
  { path: 'income', component: IncomePage, canActivate: [authGuard] },
  { path: 'goals', component: GoalsPage, canActivate: [authGuard] },
  { path: 'budgets', component: BudgetsPage, canActivate: [authGuard] },
  { path: 'reports', component: ReportsPage, canActivate: [authGuard] },
  { path: '', redirectTo: 'login', pathMatch: 'full' },
  { path: '**', redirectTo: 'login' },
];
