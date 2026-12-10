import { Injectable } from '@angular/core';
import { Budget } from './budget.service';
import { Expense } from './expense.service';
import { Income } from './income.service';

export interface BudgetRow {
  category: string;
  spent: number;
  limit: number;
  status: string;
}

export interface CategoryTotal {
  category: string;
  total: number;
  color: string;
}

export interface MonthTotal {
  month: string; // 'YYYY-MM'
  income: number;
  expense: number;
}

export interface Transaction {
  type: string; // 'income' or 'expense'
  title: string;
  amount: number;
  date: string;
}

// Calculations of the dashboard page
@Injectable({ providedIn: 'root' })
export class DashboardService {
  colors = ['#4e79a7', '#f28e2b', '#59a14f', '#e15759', '#b07aa1', '#76b7b2', '#edc948', '#9c755f'];

  // Total income of one month ('YYYY-MM')
  incomeOf(incomes: Income[], month: string): number {
    let total = 0;
    for (const income of incomes) {
      if (income.date.startsWith(month)) {
        total += Number(income.amount);
      }
    }
    return total;
  }

  // Total expenses of one month
  expensesOf(expenses: Expense[], month: string): number {
    let total = 0;
    for (const expense of expenses) {
      if (expense.date.startsWith(month)) {
        total += Number(expense.amount);
      }
    }
    return total;
  }

  // Money spent in one category during one month
  spent(expenses: Expense[], month: string, category: string): number {
    let total = 0;
    for (const expense of expenses) {
      if (expense.category === category && expense.date.startsWith(month)) {
        total += Number(expense.amount);
      }
    }
    return total;
  }

  // Spending per category, biggest first, each with its color
  categoryTotals(expenses: Expense[], month: string): CategoryTotal[] {
    const names: string[] = [];
    for (const expense of expenses) {
      if (expense.date.startsWith(month) && !names.includes(expense.category)) {
        names.push(expense.category);
      }
    }

    const list: CategoryTotal[] = [];
    for (const name of names) {
      list.push({ category: name, total: this.spent(expenses, month, name), color: '' });
    }
    list.sort((a, b) => b.total - a.total);

    let index = 0;
    for (const item of list) {
      item.color = this.colors[index % this.colors.length];
      index++;
    }
    return list;
  }

  // CSS value of the donut chart
  donut(categories: CategoryTotal[]): string {
    let total = 0;
    for (const item of categories) {
      total += item.total;
    }

    const parts: string[] = [];
    let start = 0;
    for (const item of categories) {
      const end = start + (item.total / total) * 100;
      parts.push(item.color + ' ' + start + '% ' + end + '%');
      start = end;
    }
    return 'conic-gradient(' + parts.join(', ') + ')';
  }

  budgetRows(budgets: Budget[], expenses: Expense[], month: string): BudgetRow[] {
    const rows: BudgetRow[] = [];
    for (const budget of budgets) {
      if (budget.month === month) {
        const spent = this.spent(expenses, month, budget.category);
        const limit = Number(budget.limit);
        rows.push({ category: budget.category, spent: spent, limit: limit, status: this.status(spent, limit) });
      }
    }
    return rows;
  }

  // Income and expenses of the last 6 months, ending with the selected month
  trend(incomes: Income[], expenses: Expense[], selectedMonth: string): MonthTotal[] {
    const year = Number(selectedMonth.slice(0, 4));
    const month = Number(selectedMonth.slice(5, 7));

    const list: MonthTotal[] = [];
    for (let back = 5; back >= 0; back--) {
      const key = this.toMonth(new Date(year, month - 1 - back, 1));
      list.push({ month: key, income: this.incomeOf(incomes, key), expense: this.expensesOf(expenses, key) });
    }
    return list;
  }

  // Last 5 income and expense records of one month
  recent(incomes: Income[], expenses: Expense[], month: string): Transaction[] {
    const list: Transaction[] = [];

    for (const expense of expenses) {
      if (expense.date.startsWith(month)) {
        list.push({ type: 'expense', title: expense.category, amount: Number(expense.amount), date: expense.date });
      }
    }
    for (const income of incomes) {
      if (income.date.startsWith(month)) {
        list.push({ type: 'income', title: income.source, amount: Number(income.amount), date: income.date });
      }
    }

    list.sort((a, b) => b.date.localeCompare(a.date));
    return list.slice(0, 5);
  }

  // 'over' | 'reached' | 'near' | 'ok'
  status(spent: number, limit: number): string {
    if (spent > limit) {
      return 'over';
    }
    if (spent === limit) {
      return 'reached';
    }
    if (spent >= limit * 0.8) {
      return 'near';
    }
    return 'ok';
  }

  // Date as 'YYYY-MM'
  toMonth(date: Date): string {
    const month = String(date.getMonth() + 1).padStart(2, '0');
    return date.getFullYear() + '-' + month;
  }
}
