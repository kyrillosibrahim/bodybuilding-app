import { Pipe, PipeTransform } from '@angular/core';

@Pipe({ name: 'arDate', standalone: true })
export class ArabicDatePipe implements PipeTransform {
  transform(value: Date | string | number, opts: 'full' | 'day' | 'weekday' = 'full'): string {
    const d = typeof value === 'string' || typeof value === 'number' ? new Date(value) : value;
    if (opts === 'weekday') return new Intl.DateTimeFormat('ar-EG', { weekday: 'long' }).format(d);
    if (opts === 'day') return new Intl.DateTimeFormat('ar-EG', { weekday: 'long', day: 'numeric' }).format(d);
    return new Intl.DateTimeFormat('ar-EG', {
      weekday: 'long', day: 'numeric', month: 'long', year: 'numeric',
    }).format(d);
  }
}
