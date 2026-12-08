import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { BehaviorSubject, Observable, map, from, switchMap, throwError } from 'rxjs';
import { databaseURL, firebaseAuth } from './firebase.config';

export interface Budget {
  id?: string;
  userId: string;
  month: string; // 'YYYY-MM' for example '2026-11'
  category: string;
  limit: number;
}

@Injectable({ providedIn: 'root' })
export class BudgetService {
  baseURL = databaseURL;
  budgets = new BehaviorSubject<Budget[]>([]);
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

  getBudgets(): Observable<Budget[]> {
    const userId = this.getUserId();

    return this.getToken().pipe(
      switchMap((token) =>
        this.http.get<{ [id: string]: Budget } | null>(
          this.baseURL +
            '/budgets.json?orderBy=' + encodeURIComponent('"userId"') +
            '&equalTo=' + encodeURIComponent('"' + userId + '"') +
            '&auth=' + token
        )
      ),
      map((data) => {
        const list: Budget[] = [];
        const all = data || {};

        for (const id in all) {
          const budget = all[id];
          budget.id = id;
          list.push(budget);
        }
        return list;
      }),
    );
  }

  loadBudgets() {
    this.getBudgets().subscribe({
      next: (list) => this.budgets.next(list),
      error: () => this.errorMessage.next('Could not load the budgets.'),
    });
  }

  addBudget(budget: Budget): Observable<{ name: string }> {
    return this.getToken().pipe(
      switchMap((token) =>
        this.http.post<{ name: string }>(
          this.baseURL + '/budgets.json?auth=' + token,
          JSON.stringify(budget),
          this.httpOptions
        )
      )
    );
  }

  updateBudget(id: string, budget: Budget): Observable<Budget> {
    return this.getToken().pipe(
      switchMap((token) =>
        this.http.put<Budget>(
          this.baseURL + '/budgets/' + id + '.json?auth=' + token,
          JSON.stringify(budget),
          this.httpOptions
        )
      )
    );
  }

  deleteBudget(id: string): Observable<void> {
    return this.getToken().pipe(
      switchMap((token) =>
        this.http.delete<void>(
          this.baseURL + '/budgets/' + id + '.json?auth=' + token,
          this.httpOptions
        )
      )
    );
  }
}
