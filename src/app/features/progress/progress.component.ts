import { Component, inject, signal, ChangeDetectionStrategy, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { DbService } from '../../core/db/db.service';
import { GeminiService } from '../../core/ai/gemini.service';
import { ProgressPhoto, BodyPart, BODY_PART_LABELS_AR, AiEvaluation } from '../../core/models/models';

interface PhotoView { p: ProgressPhoto; url: string; }

@Component({
  selector: 'app-progress',
  standalone: true,
  imports: [CommonModule, FormsModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="card">
      <h1>التقدم الشهري</h1>
      <p class="muted">ارفع صور أجزاء الجسم لشهر معين، وخلي الـ AI يقيّم تقدمك ويقترح خطوات.</p>

      <div class="row">
        <div class="field">
          <label>الشهر</label>
          <input class="input" type="month" [(ngModel)]="monthYear" (change)="reload()" />
        </div>
        <div class="field">
          <label>وزن نهاية الشهر (كجم)</label>
          <input class="input" type="number" [(ngModel)]="weight" />
        </div>
        <div class="field">
          <label>وزن بداية الشهر (اختياري)</label>
          <input class="input" type="number" [(ngModel)]="previousWeight" />
        </div>
      </div>

      <h3>إضافة صور</h3>
      <div class="upload-grid">
        <div *ngFor="let bp of bodyParts" class="upload-cell">
          <label class="upload-label">
            <span>{{ partAr[bp] }}</span>
            <input type="file" accept="image/*" (change)="onFile($event, bp)" />
            <div class="upload-btn"><i class="pi pi-cloud-upload"></i> اختر صورة</div>
          </label>
        </div>
      </div>
    </div>

    <div class="card" style="margin-top:16px" *ngIf="photos().length">
      <h2>صور {{ monthYear }}</h2>
      <div class="photos">
        <div class="photo" *ngFor="let pv of photos()">
          <img [src]="pv.url" alt="" />
          <div class="photo-caption">
            <strong>{{ partAr[pv.p.bodyPart] }}</strong>
            <button class="chip-x" (click)="del(pv.p.id!)">✕</button>
          </div>
        </div>
      </div>
    </div>

    <div class="card" style="margin-top:16px">
      <button class="btn" (click)="evaluate()" [disabled]="evaluating() || !photos().length || !weight">
        <i class="pi pi-sparkles"></i>
        {{ evaluating() ? 'جاري التقييم بالـ AI...' : 'قيّم تقدم الشهر بالـ AI' }}
      </button>
      <p *ngIf="err()" class="err">{{ err() }}</p>
    </div>

    <div class="card" style="margin-top:16px" *ngIf="lastEval() as ev">
      <h2>نتيجة التقييم</h2>
      <div class="big-percent">+{{ ev.percentageGain }}%</div>
      <p>{{ ev.summary }}</p>
      <h3>اقتراحات للشهر القادم:</h3>
      <ul>
        <li *ngFor="let s of ev.suggestions">{{ s }}</li>
      </ul>
    </div>
  `,
  styles: [`
    .muted { color: var(--text-soft); }
    .err { color: var(--danger); margin-top: 10px; }
    .upload-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(140px, 1fr)); gap: 10px; }
    .upload-cell input[type="file"] { display: none; }
    .upload-label { cursor: pointer; display: flex; flex-direction: column; gap: 6px; }
    .upload-label > span { font-size: 13px; color: var(--text-soft); }
    .upload-btn { background: var(--bg-elev); border: 1px dashed var(--border); padding: 12px; border-radius: 10px; text-align: center; font-size: 13px; }
    .upload-btn:hover { border-color: var(--primary); }
    .photos { display: grid; grid-template-columns: repeat(auto-fill, minmax(180px, 1fr)); gap: 12px; }
    .photo { background: var(--bg-elev); border-radius: 10px; overflow: hidden; }
    .photo img { width: 100%; height: 200px; object-fit: cover; display: block; }
    .photo-caption { display: flex; justify-content: space-between; align-items: center; padding: 8px 10px; }
    .big-percent { font-size: 48px; font-weight: 800; color: var(--success); margin: 12px 0; }
  `],
})
export class ProgressComponent implements OnInit, OnDestroy {
  private db = inject(DbService);
  private ai = inject(GeminiService);

  partAr = BODY_PART_LABELS_AR;
  bodyParts: BodyPart[] = ['chest', 'back', 'arms', 'shoulders', 'biceps', 'triceps', 'abs'];

  monthYear = '';
  weight: number | null = null;
  previousWeight: number | null = null;

  photos = signal<PhotoView[]>([]);
  evaluating = signal(false);
  err = signal('');
  lastEval = signal<AiEvaluation | null>(null);

  async ngOnInit() {
    const now = new Date();
    this.monthYear = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
    const profile = await this.db.getProfile();
    if (profile) this.weight = profile.weight;
    await this.reload();
  }

  ngOnDestroy() { this.revokeAll(); }

  private revokeAll() {
    for (const pv of this.photos()) URL.revokeObjectURL(pv.url);
  }

  async reload() {
    this.revokeAll();
    const list = await this.db.listPhotosByMonth(this.monthYear);
    this.photos.set(list.map(p => ({ p, url: URL.createObjectURL(p.blob) })));
    const evals = await this.db.listEvaluations();
    const my = evals.filter(e => e.monthYear === this.monthYear).sort((a, b) => b.evaluatedAt - a.evaluatedAt);
    this.lastEval.set(my[0] ?? null);
  }

  async onFile(ev: Event, bp: BodyPart) {
    const f = (ev.target as HTMLInputElement).files?.[0];
    if (!f) return;
    await this.db.addPhoto({ monthYear: this.monthYear, bodyPart: bp, blob: f, takenAt: Date.now() });
    (ev.target as HTMLInputElement).value = '';
    await this.reload();
  }

  async del(id: number) {
    await this.db.deletePhoto(id);
    await this.reload();
  }

  async evaluate() {
    this.err.set('');
    this.evaluating.set(true);
    try {
      const profile = await this.db.getProfile();
      if (!profile) throw new Error('لا يوجد ملف شخصي');
      const monthPlans = await this.db.listDayPlansForMonth(this.monthYear);
      const res = await this.ai.evaluateProgress({
        photos: this.photos().map(pv => pv.p),
        monthYear: this.monthYear,
        weight: Number(this.weight),
        previousWeight: this.previousWeight ? Number(this.previousWeight) : undefined,
        homeFoods: profile.homeFoods,
        monthPlans,
      });
      const id = await this.db.addEvaluation({
        monthYear: this.monthYear,
        percentageGain: res.percentageGain,
        summary: res.summary,
        suggestions: res.suggestions,
        evaluatedAt: Date.now(),
      });
      this.lastEval.set({ id: Number(id), monthYear: this.monthYear, ...res, evaluatedAt: Date.now() });
    } catch (e: any) {
      this.err.set(e?.message ?? 'حدث خطأ');
    } finally {
      this.evaluating.set(false);
    }
  }
}
