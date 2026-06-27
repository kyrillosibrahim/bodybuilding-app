import { Component, EventEmitter, Input, Output, signal, ChangeDetectionStrategy } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-food-multi-select',
  standalone: true,
  imports: [CommonModule, FormsModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="fms">
      <div class="fms-input-row">
        <input
          class="input"
          [(ngModel)]="current"
          (keydown.enter)="add(); $event.preventDefault()"
          [placeholder]="placeholder"
        />
        <button type="button" class="btn btn-sm" (click)="add()">
          <i class="pi pi-plus"></i> إضافة
        </button>
      </div>
      <div class="fms-chips" *ngIf="items?.length">
        <span class="chip" *ngFor="let it of items; let i = index">
          <span>{{ it }}</span>
          <button type="button" class="chip-x" (click)="remove(i)" aria-label="حذف">✕</button>
        </span>
      </div>
    </div>
  `,
  styles: [`
    .fms-input-row { display: flex; gap: 8px; }
    .fms-input-row .input { flex: 1; }
    .fms-chips { margin-top: 10px; display: flex; flex-wrap: wrap; }
  `],
})
export class FoodMultiSelectComponent {
  @Input() items: string[] = [];
  @Input() placeholder = 'اكتب اسم الأكل واضغط Enter';
  @Output() itemsChange = new EventEmitter<string[]>();

  current = '';

  add() {
    const val = this.current.trim();
    if (!val) return;
    if (this.items.includes(val)) { this.current = ''; return; }
    this.items = [...this.items, val];
    this.itemsChange.emit(this.items);
    this.current = '';
  }

  remove(i: number) {
    this.items = this.items.filter((_, idx) => idx !== i);
    this.itemsChange.emit(this.items);
  }
}
