import { Component, inject, signal, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { GeminiService, ChatMsg } from '../../core/ai/gemini.service';

@Component({
  selector: 'app-coach',
  standalone: true,
  imports: [CommonModule, FormsModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="card chat-card">
      <h1>🤖 المدرب الذكي</h1>
      <p class="muted">اسأل أي حاجة عن التمرين، التغذية، أو المكملات — هيرد عليك حسب بياناتك.</p>

      <div class="messages">
        <div *ngIf="!messages().length" class="empty muted">
          ابدأ المحادثة — مثلًا: «اقترحلي أكل بعد التمرين» أو «إزاي أزود وزني صح؟»
        </div>
        <div *ngFor="let m of messages()" class="msg" [class.me]="m.role === 'user'" [class.ai]="m.role === 'model'">
          <div class="bubble">{{ m.text }}</div>
        </div>
        <div *ngIf="loading()" class="msg ai">
          <div class="bubble typing">...يكتب</div>
        </div>
      </div>

      <p *ngIf="err()" class="err">{{ err() }}</p>

      <form class="composer" (ngSubmit)="send()">
        <input class="input" [(ngModel)]="draft" name="draft" placeholder="اكتب سؤالك..." [disabled]="loading()" autocomplete="off" />
        <button class="btn" type="submit" [disabled]="loading() || !draft.trim()">
          <i class="pi pi-send"></i>
        </button>
      </form>
    </div>
  `,
  styles: [`
    .muted { color: var(--text-soft); }
    .err { color: var(--danger); margin: 8px 0; }
    .chat-card { display: flex; flex-direction: column; }
    .messages { display: flex; flex-direction: column; gap: 10px; min-height: 320px; max-height: 55vh; overflow-y: auto; padding: 12px 4px; margin: 12px 0; }
    .empty { text-align: center; margin: auto; }
    .msg { display: flex; }
    .msg.me { justify-content: flex-start; }
    .msg.ai { justify-content: flex-end; }
    .bubble { max-width: 80%; padding: 10px 14px; border-radius: 14px; line-height: 1.6; white-space: pre-wrap; }
    .msg.me .bubble { background: var(--primary); color: #fff; border-bottom-right-radius: 4px; }
    .msg.ai .bubble { background: var(--bg-elev); border: 1px solid var(--border); border-bottom-left-radius: 4px; }
    .typing { opacity: .6; }
    .composer { display: flex; gap: 8px; }
    .composer .input { flex: 1; }
  `],
})
export class CoachComponent {
  private ai = inject(GeminiService);

  messages = signal<ChatMsg[]>([]);
  loading = signal(false);
  err = signal('');
  draft = '';

  async send() {
    const text = this.draft.trim();
    if (!text || this.loading()) return;
    this.draft = '';
    this.err.set('');
    this.messages.set([...this.messages(), { role: 'user', text }]);
    this.loading.set(true);
    try {
      const reply = await this.ai.chat(this.messages());
      this.messages.set([...this.messages(), { role: 'model', text: reply }]);
    } catch (e: any) {
      this.err.set(e?.message ?? 'حدث خطأ في الرد');
    } finally {
      this.loading.set(false);
    }
  }
}
