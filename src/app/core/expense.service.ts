
import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { BehaviorSubject, Observable, map, from, switchMap, throwError } from 'rxjs';
import { databaseURL, firebaseAuth } from './firebase.config';

export interface Expense {
  id?: string;
  userId: string;
  description: string;
  amount: number;
  category: string;
  date: string;
  recurring: boolean;
}

export const EXPENSE_CATEGORIES = ['Food', 'Rent', 'Transport', 'Utilities', 'Entertainment', 'Shopping'];

@Injectable({ providedIn: 'root' })
export class ExpenseService {
  baseURL = databaseURL;
  expenses = new BehaviorSubject<Expense[]>([]);
  errorMessage = new BehaviorSubject<string>('');
  httpOptions = {
    headers: new HttpHeaders({
      'Content-Type': 'application/json',
    }),
  };
  constructor(private http: HttpClient) {}
  getUserId(): string {
    const user = firebaseAuth.currentUser;
    if (user) {
      return user.uid;
    }
    return '';
  }

  getToken(): Observable<string> {
    const user = firebaseAuth.currentUser;

    if (user) {
      return from(user.getIdToken());
    }

    return throwError(() => new Error('Please login first.'));
  }

  getExpenses(): Observable<Expense[]> {
    const userId = this.getUserId();

    return this.getToken().pipe(
      switchMap((token) =>
        this.http.get<{ [id: string]: Expense } | null>(
          this.baseURL +
            '/expenses.json?orderBy=' + encodeURIComponent('"userId"') +
            '&equalTo=' + encodeURIComponent('"' + userId + '"') +
            '&auth=' + token
        )
      ),
      map((data) => {
        const list: Expense[] = [];
        const all = data || {};

        for (const id in all) {
          const expense = all[id];
          expense.id = id;
          list.push(expense);
        }
        return list;
      }),
    );
  }

  loadExpenses() {
    this.getExpenses().subscribe({
      next: (list) => this.expenses.next(list),
      error: () => this.errorMessage.next('Could not load the expenses.'),
    });
  }

  addExpense(expense: Expense): Observable<{ name: string }> {
    return this.getToken().pipe(
      switchMap((token) =>
        this.http.post<{ name: string }>(
          this.baseURL + '/expenses.json?auth=' + token,
          JSON.stringify(expense),
          this.httpOptions
        )
      )
    );
  }

  updateExpense(id: string, expense: Expense): Observable<Expense> {
    return this.getToken().pipe(
      switchMap((token) =>
        this.http.put<Expense>(
          this.baseURL + '/expenses/' + id + '.json?auth=' + token,
          JSON.stringify(expense),
          this.httpOptions
        )
      )
    );
  }

  deleteExpense(id: string): Observable<void> {
    return this.getToken().pipe(
      switchMap((token) =>
        this.http.delete<void>(
          this.baseURL + '/expenses/' + id + '.json?auth=' + token,
          this.httpOptions
        )
      )
    );
  }
}
