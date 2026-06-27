import { Component, inject, signal, computed, ChangeDetectionStrategy, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { DbService } from '../../core/db/db.service';
import { ArabicDatePipe } from '../../shared/pipes/arabic-date.pipe';
import { DayPlan } from '../../core/models/models';

interface DayCell { date: Date; iso: string; isToday: boolean; isPast: boolean; completed: boolean; }

@Component({
  selector: 'app-month-sidebar',
  standalone: true,
  imports: [CommonModule, ArabicDatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="card sidebar">
      <div class="sidebar-header">
        <button class="nav-btn" (click)="prevMonth()" aria-label="السابق"><i class="pi pi-chevron-right"></i></button>
        <h3>{{ monthLabel() }}</h3>
        <button class="nav-btn" (click)="nextMonth()" aria-label="التالي"><i class="pi pi-chevron-left"></i></button>
      </div>

      <div class="days">
        <button
          *ngFor="let d of days(); trackBy: trackIso"
          class="day"
          [class.today]="d.isToday"
          [class.past]="d.isPast"
          [class.completed]="d.completed"
          (click)="openDay(d.iso)"
        >
          <span class="day-weekday">{{ d.date | arDate:'weekday' }}</span>
          <span class="day-num">{{ d.date.getDate() }}</span>
        </button>
      </div>
    </div>
  `,
  styles: [`
    .sidebar { padding: 14px; }
    .sidebar-header { display: flex; align-items: center; justify-content: space-between; margin-bottom: 12px; }
    .nav-btn { background: transparent; border: 0; color: var(--text-soft); font-size: 18px; padding: 4px 8px; border-radius: 8px; }
    .nav-btn:hover { background: var(--bg-elev); color: var(--text); }
    h3 { margin: 0; font-size: 15px; }
    .days { display: flex; flex-direction: column; gap: 6px; }
    .day {
      display: flex; justify-content: space-between; align-items: center;
      background: var(--bg-elev); border: 1px solid var(--border); color: var(--text);
      padding: 10px 14px; border-radius: 10px; text-align: right; font-family: inherit;
      transition: background .15s, transform .1s;
    }
    .day:hover { background: var(--border); }
    .day.today { background: var(--primary); border-color: var(--primary); color: #fff; font-weight: 700; }
    .day.past { opacity: 0.45; text-decoration: line-through; }
    .day.past.completed { opacity: 0.5; background: rgba(46, 204, 113, 0.1); }
    .day.completed:not(.past) { border-color: var(--success); }
    .day-weekday { font-size: 13px; }
    .day-num { font-weight: 700; }
  `],
})
export class MonthSidebarComponent implements OnInit {
  private db = inject(DbService);
  private router = inject(Router);

  cursor = signal(new Date());
  plansMap = signal<Map<string, DayPlan>>(new Map());

  monthLabel = computed(() =>
    new Intl.DateTimeFormat('ar-EG', { month: 'long', year: 'numeric' }).format(this.cursor())
  );

  days = computed<DayCell[]>(() => {
    const c = this.cursor();
    const y = c.getFullYear(); const m = c.getMonth();
    const last = new Date(y, m + 1, 0).getDate();
    const today = new Date(); today.setHours(0, 0, 0, 0);
    const plans = this.plansMap();
    const arr: DayCell[] = [];
    for (let i = 1; i <= last; i++) {
      const date = new Date(y, m, i);
      const iso = this.toIso(date);
      arr.push({
        date, iso,
        isToday: date.getTime() === today.getTime(),
        isPast: date < today,
        completed: !!plans.get(iso)?.completed,
      });
    }
    return arr;
  });

  async ngOnInit() {
    await this.loadMonth();
  }

  private toIso(d: Date) {
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }

  private async loadMonth() {
    const c = this.cursor();
    const ym = `${c.getFullYear()}-${String(c.getMonth() + 1).padStart(2, '0')}`;
    const plans = await this.db.listDayPlansForMonth(ym);
    const map = new Map<string, DayPlan>();
    plans.forEach(p => map.set(p.date, p));
    this.plansMap.set(map);
  }

  prevMonth() {
    const c = new Date(this.cursor()); c.setMonth(c.getMonth() - 1);
    this.cursor.set(c); this.loadMonth();
  }
  nextMonth() {
    const c = new Date(this.cursor()); c.setMonth(c.getMonth() + 1);
    this.cursor.set(c); this.loadMonth();
  }

  openDay(iso: string) {
    this.router.navigate(['/day', iso]);
  }

  trackIso = (_: number, d: DayCell) => d.iso;
}
