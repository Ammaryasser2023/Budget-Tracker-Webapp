import { Component, inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { Router } from '@angular/router';
import { AuthService } from '../../core/auth.service';

// Placeholder: the dashboard owner replaces this page
@Component({
  selector: 'app-dashboard',
  imports: [MatButtonModule],
  template: `
    <main class="auth-page">
      <div>
        <h1>Welcome {{ auth.user()?.displayName }}</h1>
        <button mat-flat-button (click)="logout()">Log out</button>
      </div>
    </main>
  `,
})
export class Dashboard {
  auth = inject(AuthService);
  private router = inject(Router);

  async logout() {
    await this.auth.logout();
    await this.router.navigateByUrl('/login');
  }
}
