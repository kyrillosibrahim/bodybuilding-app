import { Component, inject, signal, ChangeDetectionStrategy, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { DbService } from '../../core/db/db.service';
import { Supplement } from '../../core/models/models';
import { GeminiService } from '../../core/ai/gemini.service';

@Component({
  selector: 'app-supplements',
  standalone: true,
  imports: [CommonModule, FormsModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="card">
      <h1>المكملات</h1>
      <p class="muted">دخّل المكملات بفوائدها وأضرارها وسعرها. مرتبة من الأرخص للأغلى.</p>

      <div class="row">
        <div class="field">
          <label>الاسم</label>
          <input class="input" [(ngModel)]="form.name" placeholder="مثلاً: واي بروتين" />
        </div>
        <div class="field">
          <label>السعر (جنيه)</label>
          <input class="input" type="number" [(ngModel)]="form.price" min="0" />
        </div>
      </div>
      <button class="btn btn-ai" (click)="analyze()" [disabled]="!form.name || loading()">
        <i class="pi pi-sparkles"></i>
        {{ loading() ? 'جاري التحليل بالـ AI...' : 'حلّل الفوائد والأضرار بالـ AI' }}
      </button>
      <p *ngIf="aiErr()" class="err">{{ aiErr() }}</p>
      <div class="row">
        <div class="field">
          <label>الفوائد</label>
          <textarea class="textarea" [(ngModel)]="form.benefits"></textarea>
        </div>
        <div class="field">
          <label>الأضرار / الآثار الجانبية</label>
          <textarea class="textarea" [(ngModel)]="form.harms"></textarea>
        </div>
      </div>
      <button class="btn" (click)="add()" [disabled]="!form.name">
        <i class="pi pi-plus"></i> إضافة
      </button>
    </div>

    <h2 style="margin-top:24px">القائمة (الأوفر أولاً)</h2>
    <div *ngFor="let s of items()" class="card supp">
      <div class="supp-head">
        <div>
          <h3>{{ s.name }}</h3>
          <span class="price">{{ s.price }} ج.م</span>
        </div>
        <div class="actions">
          <button class="btn btn-ghost btn-sm" (click)="togglePurchased(s)">
            <i class="pi" [ngClass]="s.purchased ? 'pi-check-square' : 'pi-stop'"></i>
            {{ s.purchased ? 'مشترى' : 'لم يُشترى' }}
          </button>
          <button class="btn btn-danger btn-sm" (click)="remove(s.id!)">
            <i class="pi pi-trash"></i>
          </button>
        </div>
      </div>
      <div class="grid">
        <div>
          <strong class="green">الفوائد</strong>
          <p class="muted">{{ s.benefits || '—' }}</p>
        </div>
        <div>
          <strong class="red">الأضرار</strong>
          <p class="muted">{{ s.harms || '—' }}</p>
        </div>
      </div>
    </div>
    <div *ngIf="!items().length" class="card muted center">لا توجد مكملات بعد.</div>
  `,
  styles: [`
    .muted { color: var(--text-soft); }
    .center { text-align: center; }
    .supp { margin-bottom: 12px; }
    .supp-head { display: flex; justify-content: space-between; align-items: flex-start; gap: 10px; flex-wrap: wrap; }
    .actions { display: flex; gap: 8px; }
    .price { color: var(--primary); font-weight: 700; }
    .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; margin-top: 10px; }
    @media (max-width: 600px) { .grid { grid-template-columns: 1fr; } }
    .green { color: var(--success); }
    .red { color: var(--danger); }
    .btn-ai { background: var(--accent); margin-top: 8px; }
    .err { color: var(--danger); margin: 6px 0; }
  `],
})
export class SupplementsComponent implements OnInit {
  private db = inject(DbService);
  private ai = inject(GeminiService);
  items = signal<Supplement[]>([]);
  loading = signal(false);
  aiErr = signal('');

  form: Omit<Supplement, 'id'> = { name: '', price: 0, benefits: '', harms: '', purchased: false };

  async ngOnInit() { await this.load(); }
  private async load() { this.items.set(await this.db.listSupplements()); }

  async add() {
    if (!this.form.name.trim()) return;
    await this.db.addSupplement({ ...this.form, name: this.form.name.trim(), price: Number(this.form.price) || 0 });
    this.form = { name: '', price: 0, benefits: '', harms: '', purchased: false };
    await this.load();
  }

  async togglePurchased(s: Supplement) {
    await this.db.updateSupplement({ ...s, purchased: !s.purchased });
    await this.load();
  }

  async remove(id: number) {
    await this.db.deleteSupplement(id);
    await this.load();
  }

  async analyze() {
    if (!this.form.name.trim()) return;
    this.aiErr.set('');
    this.loading.set(true);
    try {
      const res = await this.ai.analyzeSupplement(this.form.name.trim());
      this.form.benefits = res.benefits;
      this.form.harms = res.harms;
    } catch (e: any) {
      this.aiErr.set(e?.message ?? 'حدث خطأ في التحليل');
    } finally {
      this.loading.set(false);
    }
  }
}
