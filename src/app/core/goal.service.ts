import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { BehaviorSubject, Observable, map, from, switchMap, throwError } from 'rxjs';
import { databaseURL, firebaseAuth } from './firebase.config';

export interface Goal {
  id?: string;
  userId: string;
  name: string;
  target: number;
  saved: number;
  deadline: string;
}

@Injectable({ providedIn: 'root' })
export class GoalService {
  baseURL = databaseURL;
  goals = new BehaviorSubject<Goal[]>([]);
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

  getGoals(): Observable<Goal[]> {
    const userId = this.getUserId();

    return this.getToken().pipe(
      switchMap((token) =>
        this.http.get<{ [id: string]: Goal } | null>(
          this.baseURL +
            '/goals.json?orderBy=' + encodeURIComponent('"userId"') +
            '&equalTo=' + encodeURIComponent('"' + userId + '"') +
            '&auth=' + token
        )
      ),
      map((data) => {
        const list: Goal[] = [];
        const all = data || {};

        for (const id in all) {
          const goal = all[id];
          goal.id = id;
          list.push(goal);
        }
        return list;
      }),
    );
  }

  loadGoals() {
    this.getGoals().subscribe({
      next: (list) => this.goals.next(list),
      error: () => this.errorMessage.next('Could not load the goals.'),
    });
  }

  addGoal(goal: Goal): Observable<{ name: string }> {
    return this.getToken().pipe(
      switchMap((token) =>
        this.http.post<{ name: string }>(
          this.baseURL + '/goals.json?auth=' + token,
          JSON.stringify(goal),
          this.httpOptions
        )
      )
    );
  }

  updateGoal(id: string, goal: Goal): Observable<Goal> {
    return this.getToken().pipe(
      switchMap((token) =>
        this.http.put<Goal>(
          this.baseURL + '/goals/' + id + '.json?auth=' + token,
          JSON.stringify(goal),
          this.httpOptions
        )
      )
    );
  }

  deleteGoal(id: string): Observable<void> {
    return this.getToken().pipe(
      switchMap((token) =>
        this.http.delete<void>(
          this.baseURL + '/goals/' + id + '.json?auth=' + token,
          this.httpOptions
        )
      )
    );
  }
}