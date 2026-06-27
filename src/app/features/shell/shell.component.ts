import { Component, inject, signal, computed, ChangeDetectionStrategy, effect } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink, RouterLinkActive, RouterOutlet, Router } from '@angular/router';
import { DbService } from '../../core/db/db.service';
import { MonthSidebarComponent } from './month-sidebar.component';

@Component({
  selector: 'app-shell',
  standalone: true,
  imports: [CommonModule, RouterLink, RouterLinkActive, RouterOutlet, MonthSidebarComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="shell">
      <header class="shell-header">
        <nav class="tabs">
          <a routerLink="/month" routerLinkActive="active" [routerLinkActiveOptions]="{exact:false}" class="tab">
            <i class="pi pi-calendar"></i> الشهر
          </a>
          <a routerLink="/exercises" routerLinkActive="active" class="tab">
            <i class="pi pi-bolt"></i> التمارين
          </a>
          <a routerLink="/supplements" routerLinkActive="active" class="tab">
            <i class="pi pi-shopping-bag"></i> المكملات
          </a>
          <a routerLink="/progress" routerLinkActive="active" class="tab">
            <i class="pi pi-chart-line"></i> التقدم
          </a>
          <a routerLink="/coach" routerLinkActive="active" class="tab">
            <i class="pi pi-comments"></i> المدرب
          </a>
          <a routerLink="/profile" routerLinkActive="active" class="tab">
            <i class="pi pi-user"></i> الملف
          </a>
        </nav>
        <div class="header-info" *ngIf="profile() as p">
          <span><i class="pi pi-user"></i> {{ p.name }}</span>
          <span class="dot">•</span>
          <span>{{ p.weight }} كجم</span>
        </div>
      </header>

      <div class="shell-body">
        <main class="shell-main">
          <router-outlet />
        </main>
        <aside class="shell-aside">
          <app-month-sidebar />
        </aside>
      </div>
    </div>
  `,
  styles: [`
    .shell { display: flex; flex-direction: column; min-height: 100vh; }
    .shell-header {
      display: flex; align-items: center; justify-content: space-between; gap: 12px;
      padding: 12px 24px; background: var(--bg-soft); border-bottom: 1px solid var(--border);
      box-shadow: 0 2px 12px rgba(24, 34, 59, 0.05);
      position: sticky; top: 0; z-index: 100;
    }
    .tabs {
      display: flex; gap: 4px; overflow-x: auto; flex-wrap: nowrap;
      scrollbar-width: none; -webkit-overflow-scrolling: touch;
    }
    .tabs::-webkit-scrollbar { display: none; }
    .tab {
      display: inline-flex; align-items: center; gap: 6px; flex: 0 0 auto; white-space: nowrap;
      padding: 9px 14px; border-radius: 11px; color: var(--text-soft); font-weight: 700; font-size: 14px;
      transition: background .15s, color .15s;
    }
    .tab:hover { background: var(--bg-elev); color: var(--text); }
    .tab.active { background: var(--primary); color: #fff; box-shadow: 0 4px 12px rgba(255, 90, 31, 0.28); }
    .header-info { display: flex; gap: 8px; align-items: center; color: var(--text-soft); font-size: 13px; white-space: nowrap; }
    .dot { opacity: .4; }

    .shell-body { display: grid; grid-template-columns: 1fr 320px; gap: 20px; padding: 20px; flex: 1; }
    @media (max-width: 900px) {
      .shell-body { grid-template-columns: 1fr; }
      .shell-aside { order: -1; }
    }
    @media (max-width: 640px) {
      .shell-header { padding: 10px 14px; }
      .tab { padding: 8px 12px; font-size: 13px; }
      .header-info { display: none; }
      .shell-body { padding: 14px; gap: 14px; }
    }
    .shell-main { min-width: 0; }
    .shell-aside { position: sticky; top: 80px; align-self: start; max-height: calc(100vh - 100px); overflow-y: auto; }
    @media (max-width: 900px) { .shell-aside { position: static; max-height: none; } }
  `],
})
export class ShellComponent {
  private db = inject(DbService);
  private router = inject(Router);
  profile = this.db.profile;

  constructor() {
    effect(() => {
      if (this.db.ready() && !this.profile()) {
        this.router.navigateByUrl('/onboarding');
      }
    });
  }
}
