import { Component, inject, signal, ChangeDetectionStrategy, OnInit, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { DbService } from '../../core/db/db.service';
import { ArabicDatePipe } from '../../shared/pipes/arabic-date.pipe';
import { DayPlan, MUSCLE_LABELS_AR } from '../../core/models/models';

@Component({
  selector: 'app-month',
  standalone: true,
  imports: [CommonModule, RouterLink, ArabicDatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="card">
      <h1>الجدول الشهري</h1>
      <p class="muted">اضغط على أي يوم من القائمة على اليمين لفتح تفاصيله، أو من الكروت بالأسفل.</p>

      <div class="stats">
        <div class="stat">
          <span class="stat-label">أيام مكتملة</span>
          <span class="stat-value">{{ completedCount() }} / {{ totalDays() }}</span>
        </div>
        <div class="stat">
          <span class="stat-label">نسبة الالتزام</span>
          <span class="stat-value">{{ percent() }}%</span>
        </div>
      </div>
    </div>

    <h2 style="margin-top:24px">أيام الشهر</h2>
    <div class="day-grid">
      <a *ngFor="let p of monthPlans()" [routerLink]="['/day', p.date]" class="day-card" [class.completed]="p.completed">
        <div class="day-card-head">
          <strong>{{ p.date | arDate:'day' }}</strong>
          <span *ngIf="p.completed" class="check-badge"><i class="pi pi-check"></i></span>
        </div>
        <div class="muted small">
          {{ p.workoutMuscle ? muscleAr[p.workoutMuscle] : '— بدون تمرين —' }}
        </div>
      </a>
      <div *ngIf="!monthPlans().length" class="empty">
        لسه ما فيش أيام مسجلة هذا الشهر. اضغط على يوم من السايدبار للبدء.
      </div>
    </div>
  `,
  styles: [`
    .muted { color: var(--text-soft); }
    .small { font-size: 12px; }
    .stats { display: flex; gap: 16px; margin-top: 18px; flex-wrap: wrap; }
    .stat { background: var(--bg-elev); padding: 14px 18px; border-radius: 10px; display: flex; flex-direction: column; gap: 4px; min-width: 160px; }
    .stat-label { color: var(--text-soft); font-size: 12px; }
    .stat-value { font-size: 22px; font-weight: 700; color: var(--primary); }

    .day-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(220px, 1fr)); gap: 12px; }
    .day-card { background: var(--bg-soft); border: 1px solid var(--border); padding: 14px; border-radius: 10px; color: var(--text); display: block; transition: transform .1s, border-color .15s; }
    .day-card:hover { border-color: var(--primary); transform: translateY(-2px); }
    .day-card.completed { border-color: var(--success); }
    .day-card-head { display: flex; justify-content: space-between; align-items: center; margin-bottom: 4px; }
    .check-badge { color: var(--success); }
    .empty { padding: 32px; text-align: center; color: var(--text-soft); grid-column: 1 / -1; background: var(--bg-soft); border: 1px dashed var(--border); border-radius: 10px; }
  `],
})
export class MonthComponent implements OnInit {
  private db = inject(DbService);
  muscleAr = MUSCLE_LABELS_AR;

  monthPlans = signal<DayPlan[]>([]);
  totalDays = signal(30);
  completedCount = computed(() => this.monthPlans().filter(p => p.completed).length);
  percent = computed(() => {
    const t = this.totalDays(); if (!t) return 0;
    return Math.round((this.completedCount() / t) * 100);
  });

  async ngOnInit() {
    const now = new Date();
    const ym = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
    const plans = await this.db.listDayPlansForMonth(ym);
    plans.sort((a, b) => a.date.localeCompare(b.date));
    this.monthPlans.set(plans);
    this.totalDays.set(new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate());
  }
}
