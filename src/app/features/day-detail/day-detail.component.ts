import { Component, inject, signal, ChangeDetectionStrategy, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { DbService } from '../../core/db/db.service';
import { ArabicDatePipe } from '../../shared/pipes/arabic-date.pipe';
import { DayPlan, Exercise, MUSCLE_LABELS_AR, Muscle, MealItem } from '../../core/models/models';
import { FoodMultiSelectComponent } from '../../shared/components/food-multi-select/food-multi-select.component';
import { GeminiService, SuggestedMeals } from '../../core/ai/gemini.service';

type MealKey = 'breakfast' | 'lunch' | 'dinner' | 'snacks';

@Component({
  selector: 'app-day-detail',
  standalone: true,
  imports: [CommonModule, FormsModule, ArabicDatePipe, FoodMultiSelectComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="card" *ngIf="plan() as p">
      <div class="head">
        <h1>{{ dateObj() | arDate }}</h1>
        <button class="btn" [class.btn-ghost]="p.completed" (click)="toggleComplete()">
          <i class="pi" [ngClass]="p.completed ? 'pi-times' : 'pi-check'"></i>
          {{ p.completed ? 'إلغاء الإكمال' : 'تم اليوم' }}
        </button>
      </div>

      <h2>🏋️ التمارين</h2>
      <div class="row">
        <div class="field">
          <label>العضلة المستهدفة</label>
          <select class="select" [(ngModel)]="selectedMuscle" (change)="onMuscleChange()">
            <option [ngValue]="null">— اختر —</option>
            <option *ngFor="let m of muscles" [ngValue]="m">{{ muscleAr[m] }}</option>
          </select>
        </div>
        <div class="field">
          <label>معاد الجيم</label>
          <input class="input" type="time" [(ngModel)]="gymTime" (change)="persist()" />
        </div>
      </div>

      <div *ngIf="availableExercises().length; else noEx" class="exercise-list">
        <label class="ex-row" *ngFor="let e of availableExercises()">
          <input type="checkbox" [checked]="isPicked(e.id!)" (change)="togglePick(e.id!)" />
          <span>
            <strong>{{ e.name }}</strong>
            <small class="muted"> · {{ e.sets }} × {{ e.reps }}</small>
            <small class="muted" *ngIf="e.notes"> · {{ e.notes }}</small>
            <a *ngIf="e.link" class="vid-link" [href]="e.link" target="_blank" rel="noopener" (click)="$event.stopPropagation()">
              <i class="pi pi-youtube"></i> شرح
            </a>
          </span>
        </label>
      </div>
      <ng-template #noEx>
        <p class="muted" *ngIf="selectedMuscle">ما فيش تمارين متسجلة لهذه العضلة. روح تبويب "التمارين" وضيف.</p>
      </ng-template>

      <h2 style="margin-top:24px">🍽️ الوجبات</h2>
      <button class="btn btn-ai" (click)="suggestMeals()" [disabled]="loadingMeals()">
        <i class="pi pi-sparkles"></i>
        {{ loadingMeals() ? 'جاري الاقتراح بالـ AI...' : 'اقترح وجبات بالـ AI' }}
      </button>
      <p *ngIf="aiErr()" class="err">{{ aiErr() }}</p>

      <div class="ai-suggest" *ngIf="suggestions() as sg">
        <p class="muted">اقتراحات من أكل البيت — انقر لإضافتها:</p>
        <div class="sug-meal" *ngFor="let mk of mealKeys">
          <div class="sug-head">
            <strong>{{ mealLabels[mk] }}</strong>
            <button class="link" *ngIf="sg[mk].length" (click)="addAllSuggested(mk, sg[mk])">أضف الكل</button>
          </div>
          <div class="chips">
            <button class="chip" *ngFor="let name of sg[mk]" (click)="addSuggested(mk, name)">
              <i class="pi pi-plus"></i> {{ name }}
            </button>
            <span class="muted" *ngIf="!sg[mk].length">—</span>
          </div>
        </div>
      </div>

      <div class="meal">
        <h3>الفطار</h3>
        <app-food-multi-select [items]="mealNames(p.breakfast)" (itemsChange)="setMeal('breakfast', $event)" placeholder="أضف وجبة فطار" />
      </div>
      <div class="meal">
        <h3>الغدا</h3>
        <app-food-multi-select [items]="mealNames(p.lunch)" (itemsChange)="setMeal('lunch', $event)" placeholder="أضف وجبة غدا" />
      </div>
      <div class="meal">
        <h3>العشا</h3>
        <app-food-multi-select [items]="mealNames(p.dinner)" (itemsChange)="setMeal('dinner', $event)" placeholder="أضف وجبة عشا" />
      </div>
      <div class="meal">
        <h3>سناكس</h3>
        <app-food-multi-select [items]="mealNames(p.snacks)" (itemsChange)="setMeal('snacks', $event)" placeholder="أضف سناك" />
      </div>

      <div class="field" style="margin-top:18px">
        <label>ملاحظات اليوم</label>
        <textarea class="textarea" [(ngModel)]="notes" (change)="persist()"></textarea>
      </div>
    </div>
  `,
  styles: [`
    .head { display: flex; justify-content: space-between; align-items: center; gap: 12px; flex-wrap: wrap; }
    .muted { color: var(--text-soft); }
    .exercise-list { display: flex; flex-direction: column; gap: 8px; margin-top: 8px; }
    .ex-row { display: flex; gap: 10px; align-items: flex-start; padding: 8px 10px; background: var(--bg-elev); border-radius: 8px; cursor: pointer; }
    .ex-row input { margin-top: 4px; }
    .meal { margin-bottom: 14px; }
    .meal h3 { color: var(--primary-soft); }
    .btn-ai { background: var(--accent); margin-bottom: 8px; }
    .err { color: var(--danger); margin: 6px 0; }
    .vid-link { display: inline-flex; align-items: center; gap: 4px; margin-right: 8px; font-size: 12px; color: var(--accent); font-weight: 600; }
    .vid-link:hover { text-decoration: underline; }
    .ai-suggest { background: var(--bg-elev); border: 1px solid var(--border); border-radius: 10px; padding: 12px; margin-bottom: 16px; }
    .sug-meal { margin-bottom: 10px; }
    .sug-head { display: flex; justify-content: space-between; align-items: center; }
    .link { background: none; border: none; color: var(--primary); cursor: pointer; font-size: 13px; }
    .chips { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 4px; }
    .chip { display: inline-flex; align-items: center; gap: 4px; background: var(--bg-soft); border: 1px solid var(--border); border-radius: 999px; padding: 4px 10px; cursor: pointer; font-size: 13px; }
    .chip:hover { border-color: var(--primary); }
  `],
})
export class DayDetailComponent implements OnInit {
  private db = inject(DbService);
  private route = inject(ActivatedRoute);
  private ai = inject(GeminiService);
  muscleAr = MUSCLE_LABELS_AR;
  muscles: Muscle[] = ['chest', 'back', 'shoulders', 'biceps', 'triceps', 'abs', 'forearms'];

  mealKeys: MealKey[] = ['breakfast', 'lunch', 'dinner', 'snacks'];
  mealLabels: Record<MealKey, string> = { breakfast: 'الفطار', lunch: 'الغدا', dinner: 'العشا', snacks: 'سناكس' };
  suggestions = signal<SuggestedMeals | null>(null);
  loadingMeals = signal(false);
  aiErr = signal('');

  date = signal('');
  dateObj = signal(new Date());
  plan = signal<DayPlan | null>(null);
  allExercises = signal<Exercise[]>([]);
  selectedMuscle: Muscle | null = null;
  gymTime = '';
  notes = '';

  availableExercises = signal<Exercise[]>([]);

  async ngOnInit() {
    this.route.paramMap.subscribe(async (params) => {
      const iso = params.get('date')!;
      this.date.set(iso);
      this.dateObj.set(new Date(iso));
      await this.load();
    });
  }

  private async load() {
    const iso = this.date();
    let plan = await this.db.getDayPlan(iso);
    if (!plan) {
      const profile = await this.db.getProfile();
      plan = {
        date: iso, breakfast: [], lunch: [], dinner: [], snacks: [],
        exerciseIds: [], gymTime: profile?.gymTime, completed: false,
      };
      await this.db.saveDayPlan(plan);
    }
    this.plan.set(plan);
    this.selectedMuscle = plan.workoutMuscle ?? null;
    this.gymTime = plan.gymTime ?? '';
    this.notes = plan.notes ?? '';
    const all = await this.db.listExercises();
    this.allExercises.set(all);
    this.refreshAvailable();
  }

  private refreshAvailable() {
    const m = this.selectedMuscle;
    this.availableExercises.set(m ? this.allExercises().filter(e => e.muscle === m) : []);
  }

  async onMuscleChange() {
    this.refreshAvailable();
    const p = this.plan(); if (!p) return;
    p.workoutMuscle = this.selectedMuscle ?? undefined;
    p.exerciseIds = [];
    await this.db.saveDayPlan(p);
    this.plan.set({ ...p });
  }

  isPicked(id: number) { return this.plan()?.exerciseIds.includes(id) ?? false; }

  async togglePick(id: number) {
    const p = this.plan(); if (!p) return;
    p.exerciseIds = this.isPicked(id) ? p.exerciseIds.filter(x => x !== id) : [...p.exerciseIds, id];
    await this.db.saveDayPlan(p);
    this.plan.set({ ...p });
  }

  mealNames(arr: MealItem[]) { return arr.map(i => i.name); }

  async setMeal(key: MealKey, names: string[]) {
    const p = this.plan(); if (!p) return;
    p[key] = names.map(n => ({ name: n }));
    await this.db.saveDayPlan(p);
    this.plan.set({ ...p });
  }

  async suggestMeals() {
    this.aiErr.set('');
    this.loadingMeals.set(true);
    try {
      const profile = await this.db.getProfile();
      const res = await this.ai.suggestMeals({
        homeFoods: profile?.homeFoods ?? [],
        muscle: this.selectedMuscle,
        weight: profile?.weight,
      });
      this.suggestions.set(res);
    } catch (e: any) {
      this.aiErr.set(e?.message ?? 'حدث خطأ في الاقتراح');
    } finally {
      this.loadingMeals.set(false);
    }
  }

  async addSuggested(key: MealKey, name: string) {
    const p = this.plan(); if (!p) return;
    const current = p[key].map(i => i.name);
    if (current.includes(name)) return;
    await this.setMeal(key, [...current, name]);
  }

  async addAllSuggested(key: MealKey, names: string[]) {
    const p = this.plan(); if (!p) return;
    const current = p[key].map(i => i.name);
    const merged = [...current, ...names.filter(n => !current.includes(n))];
    await this.setMeal(key, merged);
  }

  async toggleComplete() {
    const p = this.plan(); if (!p) return;
    p.completed = !p.completed;
    await this.db.saveDayPlan(p);
    this.plan.set({ ...p });
  }

  async persist() {
    const p = this.plan(); if (!p) return;
    p.gymTime = this.gymTime;
    p.notes = this.notes;
    await this.db.saveDayPlan(p);
    this.plan.set({ ...p });
  }
}
