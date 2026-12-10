import { Component, OnDestroy, OnInit } from '@angular/core';
import { AsyncPipe, DatePipe, DecimalPipe, NgClass, NgStyle } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { Observable, Subscription } from 'rxjs';
import { AuthService } from '../../core/auth.service';
import { Budget, BudgetService } from '../../core/budget.service';
import {
  BudgetRow,
  CategoryTotal,
  DashboardService,
  MonthTotal,
  Transaction,
} from '../../core/dashboard.service';
import { Expense, ExpenseService } from '../../core/expense.service';
import { firebaseAuth } from '../../core/firebase.config';
import { Goal, GoalService } from '../../core/goal.service';
import { Income, IncomeService } from '../../core/income.service';

@Component({
  selector: 'app-dashboard',
  imports: [FormsModule, RouterLink, AsyncPipe, DatePipe, DecimalPipe, NgClass, NgStyle],
  templateUrl: './dashboard.html',
})
export class Dashboard implements OnInit, OnDestroy {

  links = [
    { label: 'Dashboard', path: '/dashboard' },
    { label: 'Expenses', path: '/expenses' },
    { label: 'Income', path: '/income' },
    { label: 'Budgets', path: '/budgets' },
    { label: 'Goals', path: '/goals' },
    { label: 'Reports', path: '/reports' },
  ];

  userName = '';
  selectedMonth = this.currentMonth();

  // Data from the services
  budgets: Budget[] = [];
  expenses: Expense[] = [];
  incomes: Income[] = [];
  goals: Goal[] = [];
  subscriptions: Subscription[] = [];

  budgetError$!: Observable<string>;
  expenseError$!: Observable<string>;
  incomeError$!: Observable<string>;
  goalError$!: Observable<string>;

  // Values shown on the page
  totalIncome = 0;
  totalExpenses = 0;
  totalSaved = 0;
  budgetRows: BudgetRow[] = [];
  categoryTotals: CategoryTotal[] = [];
  donut = '';
  trend: MonthTotal[] = [];
  trendMax = 0;
  recent: Transaction[] = [];

  constructor(
    private budgetService: BudgetService,
    private expenseService: ExpenseService,
    private incomeService: IncomeService,
    private goalService: GoalService,
    private dashboardService: DashboardService,
    private auth: AuthService,
    private router: Router
  ) {}

  ngOnInit() {
    this.userName = firebaseAuth.currentUser?.displayName || '';

    this.budgetError$ = this.budgetService.errorMessage;
    this.expenseError$ = this.expenseService.errorMessage;
    this.incomeError$ = this.incomeService.errorMessage;
    this.goalError$ = this.goalService.errorMessage;

    this.subscriptions.push(
      this.budgetService.budgets.subscribe((list) => {
        this.budgets = list;
        this.updateDashboard();
      })
    );

    this.subscriptions.push(
      this.expenseService.expenses.subscribe((list) => {
        this.expenses = list;
        this.updateDashboard();
      })
    );

    this.subscriptions.push(
      this.incomeService.incomes.subscribe((list) => {
        this.incomes = list;
        this.updateDashboard();
      })
    );

    this.subscriptions.push(
      this.goalService.goals.subscribe((list) => {
        this.goals = list;
        this.updateDashboard();
      })
    );

    this.budgetService.loadBudgets();
    this.expenseService.loadExpenses();
    this.incomeService.loadIncomes();
    this.goalService.loadGoals();
  }

  ngOnDestroy() {
    for (const subscription of this.subscriptions) {
      subscription.unsubscribe();
    }
  }

  // Calculate everything again when the data or the month changes
  updateDashboard() {
    if (!this.selectedMonth) {
      return;
    }

    const month = this.selectedMonth;
    const service = this.dashboardService;

    this.totalIncome = service.incomeOf(this.incomes, month);
    this.totalExpenses = service.expensesOf(this.expenses, month);

    this.totalSaved = 0;
    for (const goal of this.goals) {
      this.totalSaved += Number(goal.saved);
    }

    this.categoryTotals = service.categoryTotals(this.expenses, month);
    this.donut = service.donut(this.categoryTotals);
    this.budgetRows = service.budgetRows(this.budgets, this.expenses, month);
    this.recent = service.recent(this.incomes, this.expenses, month);
    this.trend = service.trend(this.incomes, this.expenses, month);

    this.trendMax = 0;
    for (const item of this.trend) {
      this.trendMax = Math.max(this.trendMax, item.income, item.expense);
    }
  }

  // Percentage between 0 and 100 (for the charts)
  percent(value: number, max: number): number {
    if (!max) {
      return 0;
    }
    return Math.min(100, Math.round((value / max) * 100));
  }

  // Today's month as 'YYYY-MM'
  currentMonth(): string {
    const today = new Date();
    const month = String(today.getMonth() + 1).padStart(2, '0');
    return today.getFullYear() + '-' + month;
  }

  onLogout() {
    this.auth.logout().then(() => this.router.navigate(['/login']));
  }
}
