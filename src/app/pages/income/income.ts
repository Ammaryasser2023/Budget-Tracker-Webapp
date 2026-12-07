import { Component, OnInit } from '@angular/core';
import { AsyncPipe, DatePipe, DecimalPipe, NgClass } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { Observable } from 'rxjs';
import { AuthService } from '../../core/auth.service';
import { Income, IncomeService } from '../../core/income.service';

@Component({
  selector: 'app-income',
  imports: [ReactiveFormsModule, RouterLink, AsyncPipe, DatePipe, DecimalPipe, NgClass],
  templateUrl: './income.html',
})
export class IncomePage implements OnInit {

  links = [
    { label: 'Dashboard', path: '/dashboard' },
    { label: 'Expenses', path: '/expenses' },
    { label: 'Income', path: '/income' },
    { label: 'Budgets', path: '/budgets' },
    { label: 'Goals', path: '/goals' },
    { label: 'Reports', path: '/reports' },
  ];

  form!: FormGroup;
  incomes$!: Observable<Income[]>;
  errorMessage$!: Observable<string>;
  editingId: string | null = null;
  today = new Date();

  constructor(
    private formBuilder: FormBuilder,
    private incomeService: IncomeService,
    private auth: AuthService,
    private router: Router
  ) {}

  ngOnInit() {
    this.createForm();
    this.incomes$ = this.incomeService.incomes;
    this.errorMessage$ = this.incomeService.errorMessage;
    this.incomeService.loadIncomes();
  }

  createForm(income?: Income) {
    this.form = this.formBuilder.group({
      source: [income ? income.source : '', [Validators.required, Validators.minLength(2), Validators.pattern(/\S/)]],
      amount: [income ? income.amount : null, [Validators.required, Validators.min(1)]],
      date: [income ? income.date : '', [Validators.required]],
    });
  }

  isInvalid(name: string): boolean {
    return this.form.controls[name].invalid && this.form.controls[name].touched;
  }

  // Oldest first, like the prototype
  sorted(list: Income[] | null): Income[] {
    if (!list) {
      return [];
    }
    return [...list].sort((a, b) => a.date.localeCompare(b.date));
  }

  // Total of the entries in the current month
  monthTotal(list: Income[] | null): number {
    if (!list) {
      return 0;
    }
    const month = this.today.getMonth();
    const year = this.today.getFullYear();

    return list
      .filter((income) => {
        const d = new Date(income.date);
        return d.getMonth() === month && d.getFullYear() === year;
      })
      .reduce((sum, income) => sum + income.amount, 0);
  }

  onSubmit() {
    if (!this.form.valid) {
      return;
    }

    const userId = this.incomeService.getUserId();

    if (!userId) {
      this.incomeService.errorMessage.next('Please login first.');
      return;
    }

    this.incomeService.errorMessage.next('');

    const income: Income = {
      userId: userId,
      source: this.form.value.source,
      amount: Number(this.form.value.amount),
      date: this.form.value.date,
    };

    if (this.editingId) {
      this.incomeService.updateIncome(this.editingId, income).subscribe({
        next: () => this.afterSave(),
        error: () => this.incomeService.errorMessage.next('Could not save the income.')
      });
    } else {
      this.incomeService.addIncome(income).subscribe({
        next: () => this.afterSave(),
        error: () => this.incomeService.errorMessage.next('Could not save the income.')
      });
    }
  }

  afterSave() {
    this.editingId = null;
    this.createForm();
    this.incomeService.loadIncomes();
  }

  onEdit(income: Income) {
    if (income.id) {
      this.editingId = income.id;
      this.createForm(income);
    }
  }

  onCancel() {
    this.editingId = null;
    this.createForm();
  }

  onDelete(income: Income) {
    if (income.id) {
      this.incomeService.deleteIncome(income.id).subscribe({
        next: () => this.incomeService.loadIncomes(),
        error: () => this.incomeService.errorMessage.next('Could not delete the income.')
      });
    }
  }

  onLogout() {
    this.auth.logout().then(() => this.router.navigate(['/login']));
  }
}