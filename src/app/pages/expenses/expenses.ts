
import { Component, OnInit } from '@angular/core';
import { AsyncPipe, DatePipe, DecimalPipe, NgClass } from '@angular/common';
import { FormBuilder, FormGroup, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { Observable } from 'rxjs';
import { AuthService } from '../../core/auth.service';
import { EXPENSE_CATEGORIES, Expense, ExpenseService } from '../../core/expense.service';

@Component({
  selector: 'app-expenses',
  imports: [ReactiveFormsModule, FormsModule, RouterLink, AsyncPipe, DatePipe, DecimalPipe, NgClass],
  templateUrl: './expenses.html',
})
export class Expenses implements OnInit {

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
  expenses$!: Observable<Expense[]>;
  errorMessage$!: Observable<string>;
  selectedCategory = 'All';
  editingId: string | null = null;

  constructor(
    private formBuilder: FormBuilder,
    private expenseService: ExpenseService,
    private auth: AuthService,
    private router: Router
  ) {}

  ngOnInit() {
    this.createForm();
    this.expenses$ = this.expenseService.expenses;
    this.errorMessage$ = this.expenseService.errorMessage;
    this.expenseService.loadExpenses();
  }

  createForm(expense?: Expense) {
    this.form = this.formBuilder.group({
      description: [expense ? expense.description : '', [Validators.required, Validators.minLength(2), Validators.pattern(/\S/)]],
      amount: [expense ? expense.amount : null, [Validators.required, Validators.min(1)]],
      category: [expense ? expense.category : 'Food', [Validators.required]],
      date: [expense ? expense.date : '', [Validators.required]],
      recurring: [expense ? expense.recurring : false]
    });
  }

  isInvalid(name: string): boolean {
    return this.form.controls[name].invalid && this.form.controls[name].touched;
  }

  filterByCategory(list: Expense[] | null): Expense[] {
    if (!list) {
      return [];
    }

    if (this.selectedCategory === 'All') {
      return list;
    }

    return list.filter((expense) => expense.category === this.selectedCategory);
  }

  onSubmit() {
    if (!this.form.valid) {
      return;
    }

    const userId = this.expenseService.getUserId();

    if (!userId) {
      this.expenseService.errorMessage.next('Please login first.');
      return;
    }

    this.expenseService.errorMessage.next('');

    const expense: Expense = {
      userId: userId,
      description: this.form.value.description,
      amount: Number(this.form.value.amount),
      category: this.form.value.category,
      date: this.form.value.date,
      recurring: this.form.value.recurring
    };

    if (this.editingId) {
      this.expenseService.updateExpense(this.editingId, expense).subscribe({
        next: () => this.afterSave(),
        error: () => this.expenseService.errorMessage.next('Could not save the expense.')
      });
    } else {
      this.expenseService.addExpense(expense).subscribe({
        next: () => this.afterSave(),
        error: () => this.expenseService.errorMessage.next('Could not save the expense.')
      });
    }
  }

  afterSave() {
    this.editingId = null;
    this.createForm();
    this.expenseService.loadExpenses();
  }

  onEdit(expense: Expense) {
    if (expense.id) {
      this.editingId = expense.id;
      this.createForm(expense);
    }
  }

  onCancel() {
    this.editingId = null;
    this.createForm();
  }
  onDelete(expense: Expense) {
    if (expense.id) {
      this.expenseService.deleteExpense(expense.id).subscribe({
        next: () => this.expenseService.loadExpenses(),
        error: () => this.expenseService.errorMessage.next('Could not delete the expense.')
      });
    }
  }
  onLogout() {
    this.auth.logout().then(() => this.router.navigate(['/login']));
  }
}
