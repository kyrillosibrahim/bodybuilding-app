import { Component, inject, signal, ChangeDetectionStrategy } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { DbService } from '../../core/db/db.service';
import { FoodMultiSelectComponent } from '../../shared/components/food-multi-select/food-multi-select.component';

@Component({
  selector: 'app-onboarding',
  standalone: true,
  imports: [CommonModule, FormsModule, FoodMultiSelectComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="onboarding-wrap">
      <div class="card onboarding">
        <h1>أهلاً بيك 💪</h1>
        <p class="subtitle">دخّل بياناتك الأساسية، وهتظهرلك صفحة الجدول الشهري على طول.</p>

        <div class="row">
          <div class="field">
            <label>الاسم</label>
            <input class="input" [(ngModel)]="name" placeholder="مثلاً: كيرلس" />
          </div>
          <div class="field">
            <label>السن</label>
            <input class="input" type="number" [(ngModel)]="age" min="10" max="100" />
          </div>
        </div>

        <div class="row">
          <div class="field">
            <label>الوزن (كجم)</label>
            <input class="input" type="number" [(ngModel)]="weight" min="30" max="300" />
          </div>
          <div class="field">
            <label>الطول (سم)</label>
            <input class="input" type="number" [(ngModel)]="height" min="100" max="250" />
          </div>
          <div class="field">
            <label>معاد الجيم</label>
            <input class="input" type="time" [(ngModel)]="gymTime" />
          </div>
        </div>

        <div class="field">
          <label>الأكل الموجود في البيت 🍳</label>
          <app-food-multi-select
            [items]="homeFoods()"
            (itemsChange)="homeFoods.set($event)"
            placeholder="اكتب صنف أكل واضغط Enter (مثلاً: فول، بيض، رز)"
          />
        </div>

        <button class="btn" [disabled]="!isValid()" (click)="save()">
          <i class="pi pi-check"></i>
          ابدأ الآن
        </button>
      </div>
    </div>
  `,
  styles: [`
    .onboarding-wrap { min-height: 100vh; display: flex; align-items: center; justify-content: center; padding: 24px; }
    .onboarding { max-width: 680px; width: 100%; }
    .subtitle { color: var(--text-soft); margin-top: -8px; margin-bottom: 22px; }
    .warn { color: var(--warning); font-size: 12px; }
  `],
})
export class OnboardingComponent {
  private db = inject(DbService);
  private router = inject(Router);

  name = '';
  age: number | null = null;
  weight: number | null = null;
  height: number | null = null;
  gymTime = '18:00';
  homeFoods = signal<string[]>([]);

  isValid() {
    return !!this.name && !!this.age && !!this.weight && !!this.height;
  }

  async save() {
    if (!this.isValid()) return;
    await this.db.saveProfile({
      name: this.name.trim(),
      age: Number(this.age),
      weight: Number(this.weight),
      height: Number(this.height),
      gymTime: this.gymTime,
      homeFoods: this.homeFoods(),
    });
    // also seed foods store
    for (const f of this.homeFoods()) {
      await this.db.addFood({ name: f, addedAt: Date.now() });
    }
    this.router.navigateByUrl('/month');
  }
}
