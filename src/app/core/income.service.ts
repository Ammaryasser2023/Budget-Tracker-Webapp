import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { BehaviorSubject, Observable, map, from, switchMap, throwError } from 'rxjs';
import { databaseURL, firebaseAuth } from './firebase.config';

export interface Income {
  id?: string;
  userId: string;
  source: string;
  amount: number;
  date: string;
}

@Injectable({ providedIn: 'root' })
export class IncomeService {
  baseURL = databaseURL;
  incomes = new BehaviorSubject<Income[]>([]);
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

  getIncomes(): Observable<Income[]> {
    const userId = this.getUserId();

    return this.getToken().pipe(
      switchMap((token) =>
        this.http.get<{ [id: string]: Income } | null>(
          this.baseURL +
            '/income.json?orderBy=' + encodeURIComponent('"userId"') +
            '&equalTo=' + encodeURIComponent('"' + userId + '"') +
            '&auth=' + token
        )
      ),
      map((data) => {
        const list: Income[] = [];
        const all = data || {};

        for (const id in all) {
          const income = all[id];
          income.id = id;
          list.push(income);
        }
        return list;
      }),
    );
  }

  loadIncomes() {
    this.getIncomes().subscribe({
      next: (list) => this.incomes.next(list),
      error: () => this.errorMessage.next('Could not load the income.'),
    });
  }

  addIncome(income: Income): Observable<{ name: string }> {
    return this.getToken().pipe(
      switchMap((token) =>
        this.http.post<{ name: string }>(
          this.baseURL + '/income.json?auth=' + token,
          JSON.stringify(income),
          this.httpOptions
        )
      )
    );
  }

  updateIncome(id: string, income: Income): Observable<Income> {
    return this.getToken().pipe(
      switchMap((token) =>
        this.http.put<Income>(
          this.baseURL + '/income/' + id + '.json?auth=' + token,
          JSON.stringify(income),
          this.httpOptions
        )
      )
    );
  }

  deleteIncome(id: string): Observable<void> {
    return this.getToken().pipe(
      switchMap((token) =>
        this.http.delete<void>(
          this.baseURL + '/income/' + id + '.json?auth=' + token,
          this.httpOptions
        )
      )
    );
  }
}