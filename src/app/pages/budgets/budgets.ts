import { Component, OnDestroy, OnInit } from '@angular/core';
import { AsyncPipe, DatePipe, DecimalPipe, NgClass, NgStyle } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { Observable, Subscription } from 'rxjs';
import { AuthService } from '../../core/auth.service';
import { Budget, BudgetService } from '../../core/budget.service';
import { EXPENSE_CATEGORIES, Expense, ExpenseService } from '../../core/expense.service';

@Component({
  selector: 'app-budgets',
  imports: [ReactiveFormsModule, RouterLink, AsyncPipe, DatePipe, DecimalPipe, NgClass, NgStyle],
  templateUrl: './budgets.html',
})
export class BudgetsPage implements OnInit, OnDestroy {

  links = [
    { label: 'Dashboard', path: '/dashboard' },
    { label: 'Expenses', path: '/expenses' },
    { label: 'Income', path: '/income' },
    { label: 'Budgets', path: '/budgets' },
    { label: 'Goals', path: '/goals' },
    { label: 'Reports', path: '/reports' },
  ];

  categories = EXPENSE_CATEGORIES;
  form!: FormGroup;
  errorMessage$!: Observable<string>;
  editingBudget: Budget | null = null;

  // The month that is shown on the page, starts with the current month
  selectedMonth = this.currentMonth();

  budgets: Budget[] = [];
  expenses: Expense[] = [];
  subscriptions: Subscription[] = [];

  constructor(
    private formBuilder: FormBuilder,
    private budgetService: BudgetService,
    private expenseService: ExpenseService,
    private auth: AuthService,
    private router: Router
  ) {}

  ngOnInit() {
    this.createForm();
    this.errorMessage$ = this.budgetService.errorMessage;

    // Budgets of the user
    this.subscriptions.push(
      this.budgetService.budgets.subscribe((list) => (this.budgets = list))
    );

    // Expenses of the user (from the expenses service) to know how much was spent
    this.subscriptions.push(
      this.expenseService.expenses.subscribe((list) => (this.expenses = list))
    );

    this.budgetService.loadBudgets();
    this.expenseService.loadExpenses();
  }

  ngOnDestroy() {
    for (const subscription of this.subscriptions) {
      subscription.unsubscribe();
    }
  }

  // Today's month as 'YYYY-MM'
  currentMonth(): string {
    const today = new Date();
    const month = String(today.getMonth() + 1).padStart(2, '0');
    return today.getFullYear() + '-' + month;
  }

  createForm(budget?: Budget) {
    this.form = this.formBuilder.group({
      month: [budget ? budget.month : this.selectedMonth, [Validators.required]],
      category: [budget ? budget.category : 'Food', [Validators.required]],
      limit: [budget ? budget.limit : null, [Validators.required, Validators.min(1)]],
    });
  }

  // Called by (change) on the month input: show the budgets of the chosen month
  onMonthChange() {
    if (this.form.value.month) {
      this.selectedMonth = this.form.value.month;
    }
  }

  isInvalid(name: string): boolean {
    return this.form.controls[name].invalid && this.form.controls[name].touched;
  }

  // Budgets of the selected month only
  monthBudgets(): Budget[] {
    return this.budgets.filter((budget) => budget.month === this.selectedMonth);
  }

  // Money spent in one category during the selected month
  spent(category: string): number {
    let total = 0;
    for (const expense of this.expenses) {
      if (expense.category === category && expense.date.startsWith(this.selectedMonth)) {
        total += Number(expense.amount);
      }
    }
    return total;
  }

  totalLimit(): number {
    let total = 0;
    for (const budget of this.monthBudgets()) {
      total += Number(budget.limit);
    }
    return total;
  }

  totalSpent(): number {
    let total = 0;
    for (const budget of this.monthBudgets()) {
      total += this.spent(budget.category);
    }
    return total;
  }

  // Used percentage between 0 and 100 (for the progress bar width)
  percent(spent: number, limit: number): number {
    if (!limit) {
      return 0;
    }
    return Math.min(100, Math.round((spent / limit) * 100));
  }

  // 'over' | 'reached' | 'near' | 'ok'
  status(budget: Budget): string {
    const spent = this.spent(budget.category);
    if (spent > budget.limit) {
      return 'over';
    }
    if (spent === budget.limit) {
      return 'reached';
    }
    if (spent >= budget.limit * 0.8) {
      return 'near';
    }
    return 'ok';
  }

  // Difference between the limit and what was spent (always positive)
  difference(budget: Budget): number {
    return Math.abs(budget.limit - this.spent(budget.category));
  }

  onSubmit() {
    if (!this.form.valid) {
      return;
    }

    const userId = this.budgetService.getUserId();

    if (!userId) {
      this.budgetService.errorMessage.next('Please login first.');
      return;
    }

    this.budgetService.errorMessage.next('');

    const budget: Budget = {
      userId: userId,
      month: this.form.value.month,
      category: this.form.value.category,
      limit: Number(this.form.value.limit),
    };

    // One limit per category per month: if it already exists we update it
    let existingId = '';
    for (const item of this.budgets) {
      if (item.id && item.month === budget.month && item.category === budget.category) {
        existingId = item.id;
      }
    }

    let editingId = '';
    if (this.editingBudget && this.editingBudget.id) {
      editingId = this.editingBudget.id;
    }

    if (editingId) {
      if (existingId && existingId !== editingId) {
        this.budgetService.errorMessage.next('A limit for ' + budget.category + ' in this month already exists.');
      } else {
        this.save(editingId, budget);
      }
    } else if (existingId) {
      this.save(existingId, budget);
    } else {
      this.budgetService.addBudget(budget).subscribe({
        next: () => this.afterSave(),
        error: () => this.budgetService.errorMessage.next('Could not save the budget.')
      });
    }
  }

  save(id: string, budget: Budget) {
    this.budgetService.updateBudget(id, budget).subscribe({
      next: () => this.afterSave(),
      error: () => this.budgetService.errorMessage.next('Could not save the budget.')
    });
  }

  afterSave() {
    this.editingBudget = null;
    this.createForm();
    this.budgetService.loadBudgets();
  }

  onEdit(budget: Budget) {
    this.editingBudget = budget;
    this.createForm(budget);
  }

  onCancel() {
    this.editingBudget = null;
    this.createForm();
  }

  onDelete(budget: Budget) {
    if (budget.id) {
      this.budgetService.deleteBudget(budget.id).subscribe({
        next: () => this.budgetService.loadBudgets(),
        error: () => this.budgetService.errorMessage.next('Could not delete the budget.')
      });
    }
  }

  onLogout() {
    this.auth.logout().then(() => this.router.navigate(['/login']));
  }
}
