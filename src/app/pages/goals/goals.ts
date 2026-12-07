import { Component, OnInit } from '@angular/core';
import { AsyncPipe, DatePipe, DecimalPipe, NgClass } from '@angular/common';
import { FormBuilder, FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { Observable } from 'rxjs';
import { AuthService } from '../../core/auth.service';
import { Goal, GoalService } from '../../core/goal.service';

@Component({
  selector: 'app-goals',
  imports: [ReactiveFormsModule, RouterLink, AsyncPipe, DatePipe, DecimalPipe, NgClass],
  templateUrl: './goals.html',
})
export class GoalsPage implements OnInit {

  links = [
    { label: 'Dashboard', path: '/dashboard' },
    { label: 'Expenses', path: '/expenses' },
    { label: 'Income', path: '/income' },
    { label: 'Budgets', path: '/budgets' },
    { label: 'Goals', path: '/goals' },
    { label: 'Reports', path: '/reports' },
  ];

  form!: FormGroup;
  goals$!: Observable<Goal[]>;
  errorMessage$!: Observable<string>;
  editingGoal: Goal | null = null;

  // "Add money" box shown on one goal card at a time
  addingId: string | null = null;
  moneyControl = new FormControl<number | null>(null, [Validators.required, Validators.min(1)]);

  constructor(
    private formBuilder: FormBuilder,
    private goalService: GoalService,
    private auth: AuthService,
    private router: Router
  ) {}

  ngOnInit() {
    this.createForm();
    this.goals$ = this.goalService.goals;
    this.errorMessage$ = this.goalService.errorMessage;
    this.goalService.loadGoals();
  }

  createForm(goal?: Goal) {
    this.form = this.formBuilder.group({
      name: [goal ? goal.name : '', [Validators.required, Validators.minLength(2), Validators.pattern(/\S/)]],
      target: [goal ? goal.target : null, [Validators.required, Validators.min(1)]],
      deadline: [goal ? goal.deadline : '', [Validators.required]],
    });
  }

  isInvalid(name: string): boolean {
    return this.form.controls[name].invalid && this.form.controls[name].touched;
  }

  // Progress in percent, between 0 and 100
  percent(goal: Goal): number {
    if (!goal.target) {
      return 0;
    }
    return Math.min(100, Math.round((goal.saved / goal.target) * 100));
  }

  // A goal is done when the saved money reaches the target
  isDone(goal: Goal): boolean {
    return goal.saved >= goal.target;
  }

  // Money still needed to reach the target
  remaining(goal: Goal): number {
    return Math.max(0, goal.target - goal.saved);
  }

  onSubmit() {
    if (!this.form.valid) {
      return;
    }

    const userId = this.goalService.getUserId();

    if (!userId) {
      this.goalService.errorMessage.next('Please login first.');
      return;
    }

    this.goalService.errorMessage.next('');

    const goal: Goal = {
      userId: userId,
      name: this.form.value.name,
      target: Number(this.form.value.target),
      // a new goal starts at 0, an edited goal keeps its saved money
      saved: this.editingGoal ? this.editingGoal.saved : 0,
      deadline: this.form.value.deadline,
    };

    if (this.editingGoal && this.editingGoal.id) {
      this.goalService.updateGoal(this.editingGoal.id, goal).subscribe({
        next: () => this.afterSave(),
        error: () => this.goalService.errorMessage.next('Could not save the goal.')
      });
    } else {
      this.goalService.addGoal(goal).subscribe({
        next: () => this.afterSave(),
        error: () => this.goalService.errorMessage.next('Could not save the goal.')
      });
    }
  }

  afterSave() {
    this.editingGoal = null;
    this.createForm();
    this.goalService.loadGoals();
  }

  onEdit(goal: Goal) {
    this.addingId = null;
    this.editingGoal = goal;
    this.createForm(goal);
  }

  onCancel() {
    this.editingGoal = null;
    this.createForm();
  }

  onDelete(goal: Goal) {
    if (goal.id) {
      this.goalService.deleteGoal(goal.id).subscribe({
        next: () => this.goalService.loadGoals(),
        error: () => this.goalService.errorMessage.next('Could not delete the goal.')
      });
    }
  }

  // Add money
  openAddMoney(goal: Goal) {
    this.addingId = goal.id ?? null;
    // The amount can not be more than what is still needed
    this.moneyControl.setValidators([
      Validators.required,
      Validators.min(1),
      Validators.max(this.remaining(goal)),
    ]);
    this.moneyControl.reset(null);
  }

  cancelAddMoney() {
    this.addingId = null;
  }

  confirmAddMoney(goal: Goal) {
    if (!goal.id || this.moneyControl.invalid) {
      this.moneyControl.markAsTouched();
      return;
    }

    this.goalService.errorMessage.next('');

    const updated: Goal = { ...goal, saved: goal.saved + Number(this.moneyControl.value) };
    delete updated.id;

    this.goalService.updateGoal(goal.id, updated).subscribe({
      next: () => {
        this.addingId = null;
        this.goalService.loadGoals();
      },
      error: () => this.goalService.errorMessage.next('Could not add the money.')
    });
  }

  onLogout() {
    this.auth.logout().then(() => this.router.navigate(['/login']));
  }
}