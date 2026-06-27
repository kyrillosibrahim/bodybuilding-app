import { Component, inject, signal, ChangeDetectionStrategy, OnInit, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { DbService } from '../../core/db/db.service';
import { Exercise, MUSCLE_LABELS_AR, Muscle } from '../../core/models/models';
import { GeminiService } from '../../core/ai/gemini.service';

@Component({
  selector: 'app-exercises',
  standalone: true,
  imports: [CommonModule, FormsModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="card">
      <h1>التمارين</h1>
      <p class="muted">سجّل تمارين كل عضلة (ما عدا الرجل). هتظهر لما تختار العضلة في تفاصيل اليوم.</p>

      <div class="form-row">
        <select class="select" [(ngModel)]="form.muscle">
          <option *ngFor="let m of muscles" [ngValue]="m">{{ muscleAr[m] }}</option>
        </select>
        <input class="input" [(ngModel)]="form.name" placeholder="اسم التمرين" />
        <input class="input" type="number" [(ngModel)]="form.sets" placeholder="مجموعات" min="1" max="20" />
        <input class="input" [(ngModel)]="form.reps" placeholder="عدات (8-12)" />
        <input class="input" [(ngModel)]="form.notes" placeholder="ملاحظات" />
        <button class="btn" (click)="add()" [disabled]="!form.name">
          <i class="pi pi-plus"></i> إضافة
        </button>
      </div>

      <div class="ai-bar">
        <button class="btn btn-ai" (click)="suggest()" [disabled]="loading()">
          <i class="pi pi-sparkles"></i>
          {{ loading() ? 'جاري الاقتراح بالـ AI...' : 'اقترح تمارين لـ ' + muscleAr[form.muscle] + ' بالـ AI' }}
        </button>
        <p *ngIf="aiErr()" class="err">{{ aiErr() }}</p>
      </div>

      <div class="ai-suggest" *ngIf="suggested().length">
        <div class="sug-head">
          <strong>اقتراحات لـ {{ muscleAr[form.muscle] }}</strong>
          <button class="link" (click)="addAll()">أضف الكل</button>
        </div>
        <table>
          <thead><tr><th>الاسم</th><th>مجموعات</th><th>عدات</th><th>ملاحظات</th><th></th></tr></thead>
          <tbody>
            <tr *ngFor="let e of suggested()">
              <td>
                <strong>{{ e.name }}</strong>
                <a *ngIf="e.link" class="vid-link" [href]="e.link" target="_blank" rel="noopener">
                  <i class="pi pi-youtube"></i> شرح
                </a>
              </td>
              <td>{{ e.sets }}</td>
              <td>{{ e.reps }}</td>
              <td class="muted">{{ e.notes }}</td>
              <td><button class="btn btn-sm" (click)="addOne(e)"><i class="pi pi-plus"></i></button></td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <h2 style="margin-top:24px">القائمة</h2>
    <div class="card" *ngIf="!exercises().length">
      <p class="muted center">لا توجد تمارين بعد.</p>
    </div>

    <div *ngFor="let group of grouped()" class="card group">
      <h3>{{ muscleAr[group.muscle] }} <small class="muted">({{ group.items.length }})</small></h3>
      <table>
        <thead>
          <tr>
            <th>الاسم</th><th>مجموعات</th><th>عدات</th><th>ملاحظات</th><th></th>
          </tr>
        </thead>
        <tbody>
          <tr *ngFor="let e of group.items">
            <td>
              <strong>{{ e.name }}</strong>
              <a *ngIf="e.link" class="vid-link" [href]="e.link" target="_blank" rel="noopener">
                <i class="pi pi-youtube"></i> شرح
              </a>
            </td>
            <td>{{ e.sets }}</td>
            <td>{{ e.reps }}</td>
            <td class="muted">{{ e.notes }}</td>
            <td>
              <button class="btn btn-danger btn-sm" (click)="remove(e.id!)">
                <i class="pi pi-trash"></i>
              </button>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  `,
  styles: [`
    .muted { color: var(--text-soft); }
    .center { text-align: center; }
    .form-row { display: grid; grid-template-columns: repeat(6, 1fr); gap: 8px; }
    @media (max-width: 720px) { .form-row { grid-template-columns: 1fr 1fr; } }
    .group { margin-bottom: 14px; }
    .ai-bar { margin-top: 12px; }
    .btn-ai { background: var(--accent); }
    .err { color: var(--danger); margin: 6px 0; }
    .vid-link { display: inline-flex; align-items: center; gap: 4px; margin-right: 10px; font-size: 12px; color: var(--accent); font-weight: 600; }
    .vid-link:hover { text-decoration: underline; }
    .ai-suggest { margin-top: 12px; background: var(--bg-elev); border: 1px solid var(--border); border-radius: 10px; padding: 12px; }
    .sug-head { display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px; }
    .link { background: none; border: none; color: var(--primary); cursor: pointer; font-size: 13px; }
  `],
})
export class ExercisesComponent implements OnInit {
  private db = inject(DbService);
  private ai = inject(GeminiService);
  muscleAr = MUSCLE_LABELS_AR;
  muscles: Muscle[] = ['chest', 'back', 'shoulders', 'biceps', 'triceps', 'abs', 'forearms'];

  exercises = signal<Exercise[]>([]);
  form: Omit<Exercise, 'id'> = { muscle: 'chest', name: '', sets: 4, reps: '8-12', notes: '' };

  suggested = signal<Omit<Exercise, 'id'>[]>([]);
  loading = signal(false);
  aiErr = signal('');

  grouped = computed(() => {
    const map = new Map<Muscle, Exercise[]>();
    for (const e of this.exercises()) {
      if (!map.has(e.muscle)) map.set(e.muscle, []);
      map.get(e.muscle)!.push(e);
    }
    return this.muscles.filter(m => map.has(m)).map(m => ({ muscle: m, items: map.get(m)! }));
  });

  async ngOnInit() { await this.load(); }
  private async load() { this.exercises.set(await this.db.listExercises()); }

  async add() {
    if (!this.form.name.trim()) return;
    await this.db.addExercise({ ...this.form, name: this.form.name.trim() });
    this.form = { muscle: this.form.muscle, name: '', sets: 4, reps: '8-12', notes: '' };
    await this.load();
  }

  async remove(id: number) {
    await this.db.deleteExercise(id);
    await this.load();
  }

  async suggest() {
    this.aiErr.set('');
    this.loading.set(true);
    try {
      this.suggested.set(await this.ai.suggestExercises(this.form.muscle));
    } catch (e: any) {
      this.aiErr.set(e?.message ?? 'حدث خطأ في الاقتراح');
    } finally {
      this.loading.set(false);
    }
  }

  async addOne(e: Omit<Exercise, 'id'>) {
    await this.db.addExercise(e);
    this.suggested.set(this.suggested().filter(x => x !== e));
    await this.load();
  }

  async addAll() {
    for (const e of this.suggested()) await this.db.addExercise(e);
    this.suggested.set([]);
    await this.load();
  }
}
