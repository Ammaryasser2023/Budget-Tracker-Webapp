import { Component, OnDestroy, OnInit } from '@angular/core';
import { DatePipe, DecimalPipe, NgClass } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { Subscription } from 'rxjs';
import { AuthService } from '../../core/auth.service';
import { Budget, BudgetService } from '../../core/budget.service';
import { Expense, ExpenseService } from '../../core/expense.service';
import { Income, IncomeService } from '../../core/income.service';

// One row of the "Income vs. expenses and savings" table
interface MonthRow {
  month: string; // 'YYYY-MM'
  income: number;
  expenses: number;
  saved: number;
}

// One row of the "Budget variance" table
interface VarianceRow {
  category: string;
  budget: number;
  actual: number;
  difference: number; // always positive
  status: 'over' | 'under' | 'equal';
}

@Component({
  selector: 'app-reports',
  imports: [ReactiveFormsModule, RouterLink, DatePipe, DecimalPipe, NgClass],
  templateUrl: './reports.html',
})
export class ReportsPage implements OnInit, OnDestroy {

  links = [
    { label: 'Dashboard', path: '/dashboard' },
    { label: 'Expenses', path: '/expenses' },
    { label: 'Income', path: '/income' },
    { label: 'Budgets', path: '/budgets' },
    { label: 'Goals', path: '/goals' },
    { label: 'Reports', path: '/reports' },
  ];

  form!: FormGroup;
  message = '';

  // The range that is shown in the report (changes when "Generate report" is clicked)
  fromMonth = '';
  toMonth = '';

  incomes: Income[] = [];
  expenses: Expense[] = [];
  budgets: Budget[] = [];
  subscriptions: Subscription[] = [];

  constructor(
    private formBuilder: FormBuilder,
    private incomeService: IncomeService,
    private expenseService: ExpenseService,
    private budgetService: BudgetService,
    private auth: AuthService,
    private router: Router
  ) {}

  ngOnInit() {
    // Default range: the last 6 months, ending with the current month
    const to = this.currentMonth();
    const from = this.addMonths(to, -5);

    this.form = this.formBuilder.group({
      from: [from, [Validators.required]],
      to: [to, [Validators.required]],
    });

    this.fromMonth = from;
    this.toMonth = to;

    this.subscriptions.push(
      this.incomeService.incomes.subscribe((list) => (this.incomes = list)),
      this.expenseService.expenses.subscribe((list) => (this.expenses = list)),
      this.budgetService.budgets.subscribe((list) => (this.budgets = list)),
      this.incomeService.errorMessage.subscribe((text) => { if (text) { this.message = text; } }),
      this.expenseService.errorMessage.subscribe((text) => { if (text) { this.message = text; } }),
      this.budgetService.errorMessage.subscribe((text) => { if (text) { this.message = text; } }),
    );

    this.incomeService.loadIncomes();
    this.expenseService.loadExpenses();
    this.budgetService.loadBudgets();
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

  // Add (or subtract) months to a 'YYYY-MM' value
  addMonths(month: string, amount: number): string {
    const [year, m] = month.split('-').map(Number);
    const index = year * 12 + (m - 1) + amount;
    const newYear = Math.floor(index / 12);
    const newMonth = String((index % 12) + 1).padStart(2, '0');
    return newYear + '-' + newMonth;
  }

  isInvalid(name: string): boolean {
    return this.form.controls[name].invalid && this.form.controls[name].touched;
  }

  onGenerate() {
    if (!this.form.valid) {
      this.form.markAllAsTouched();
      return;
    }

    const from: string = this.form.value.from;
    const to: string = this.form.value.to;

    // 'YYYY-MM' strings can be compared directly
    if (from > to) {
      this.message = 'The "From" month must be before the "To" month.';
      return;
    }

    this.message = '';
    this.fromMonth = from;
    this.toMonth = to;

    // Refresh the data so the report is up to date
    this.incomeService.loadIncomes();
    this.expenseService.loadExpenses();
    this.budgetService.loadBudgets();
  }

  // All the months between fromMonth and toMonth
  months(): string[] {
    const list: string[] = [];
    let current = this.fromMonth;

    while (current <= this.toMonth) {
      list.push(current);
      current = this.addMonths(current, 1);
    }
    return list;
  }

  // Table 1: income, expenses and saved money for each month
  monthRows(): MonthRow[] {
    return this.months().map((month) => {
      let income = 0;
      for (const item of this.incomes) {
        if (item.date.startsWith(month)) {
          income += Number(item.amount);
        }
      }

      let expenses = 0;
      for (const item of this.expenses) {
        if (item.date.startsWith(month)) {
          expenses += Number(item.amount);
        }
      }

      return { month: month, income: income, expenses: expenses, saved: income - expenses };
    });
  }

  totalIncome(): number {
    return this.monthRows().reduce((sum, row) => sum + row.income, 0);
  }

  totalExpenses(): number {
    return this.monthRows().reduce((sum, row) => sum + row.expenses, 0);
  }

  totalSaved(): number {
    return this.totalIncome() - this.totalExpenses();
  }

  // Money spent in one category during one month
  spent(category: string, month: string): number {
    let total = 0;
    for (const expense of this.expenses) {
      if (expense.category === category && expense.date.startsWith(month)) {
        total += Number(expense.amount);
      }
    }
    return total;
  }

  // Table 2: budget vs. actual for each category in the last month of the range
  varianceRows(): VarianceRow[] {
    return this.budgets
      .filter((budget) => budget.month === this.toMonth)
      .map((budget) => {
        const actual = this.spent(budget.category, this.toMonth);
        const limit = Number(budget.limit);

        let status: 'over' | 'under' | 'equal' = 'equal';
        if (actual > limit) {
          status = 'over';
        } else if (actual < limit) {
          status = 'under';
        }

        return {
          category: budget.category,
          budget: limit,
          actual: actual,
          difference: Math.abs(limit - actual),
          status: status,
        };
      });
  }

  onLogout() {
    this.auth.logout().then(() => this.router.navigate(['/login']));
  }
}
