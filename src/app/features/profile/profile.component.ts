import { Component, inject, signal, ChangeDetectionStrategy, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { DbService } from '../../core/db/db.service';
import { FoodMultiSelectComponent } from '../../shared/components/food-multi-select/food-multi-select.component';

@Component({
  selector: 'app-profile',
  standalone: true,
  imports: [CommonModule, FormsModule, FoodMultiSelectComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="card">
      <h1>الملف الشخصي</h1>
      <p class="muted">تعديل بياناتك في أي وقت.</p>

      <div class="row">
        <div class="field">
          <label>الاسم</label>
          <input class="input" [(ngModel)]="name" />
        </div>
        <div class="field">
          <label>السن</label>
          <input class="input" type="number" [(ngModel)]="age" />
        </div>
      </div>

      <div class="row">
        <div class="field">
          <label>الوزن (كجم)</label>
          <input class="input" type="number" [(ngModel)]="weight" />
        </div>
        <div class="field">
          <label>الطول (سم)</label>
          <input class="input" type="number" [(ngModel)]="height" />
        </div>
        <div class="field">
          <label>معاد الجيم</label>
          <input class="input" type="time" [(ngModel)]="gymTime" />
        </div>
      </div>

      <div class="field">
        <label>الأكل الموجود في البيت</label>
        <app-food-multi-select [items]="homeFoods()" (itemsChange)="homeFoods.set($event)" />
      </div>

      <button class="btn" (click)="save()" [disabled]="saving()">
        <i class="pi pi-save"></i> {{ saving() ? 'جاري الحفظ...' : 'حفظ التغييرات' }}
      </button>
      <span *ngIf="saved()" class="ok-msg"><i class="pi pi-check"></i> تم الحفظ</span>
    </div>
  `,
  styles: [`
    .muted { color: var(--text-soft); }
    .warn { color: var(--warning); font-size: 12px; }
    .ok-msg { color: var(--success); margin-right: 12px; font-size: 13px; }
  `],
})
export class ProfileComponent implements OnInit {
  private db = inject(DbService);

  name = ''; age: number | null = null; weight: number | null = null; height: number | null = null;
  gymTime = '18:00';
  homeFoods = signal<string[]>([]);
  saving = signal(false); saved = signal(false);

  async ngOnInit() {
    const p = await this.db.getProfile();
    if (p) {
      this.name = p.name; this.age = p.age; this.weight = p.weight; this.height = p.height;
      this.gymTime = p.gymTime;
      this.homeFoods.set(p.homeFoods ?? []);
    }
  }

  async save() {
    this.saving.set(true);
    await this.db.saveProfile({
      name: this.name.trim(), age: Number(this.age), weight: Number(this.weight),
      height: Number(this.height), gymTime: this.gymTime,
      homeFoods: this.homeFoods(),
    });
    this.saving.set(false);
    this.saved.set(true);
    setTimeout(() => this.saved.set(false), 2000);
  }
}
