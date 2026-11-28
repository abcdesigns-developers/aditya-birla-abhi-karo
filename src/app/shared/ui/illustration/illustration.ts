import { NgOptimizedImage } from '@angular/common';
import { Component, input, signal } from '@angular/core';

/**
 * An illustration from /public. Until the file exists it shows a dashed
 * placeholder with the expected path, so the layout can be built before
 * the artwork arrives.
 */
@Component({
  selector: 'app-illustration',
  imports: [NgOptimizedImage],
  host: { class: 'block' },
  template: `
    @if (!missing()) {
      <img
        class="w-full h-3/5 object-contain"
        [ngSrc]="src()"
        [width]="width()"
        [height]="height()"
        [alt]="alt()"
        (error)="missing.set(true)"
      />
    } @else {
      <span
        class="flex size-full flex-col items-center justify-center gap-1 rounded-lg border-2 border-dashed border-ink-65 bg-white/80 p-3 text-center text-xs leading-snug text-ink-90"
        aria-hidden="true"
      >
        <span class="font-semibold">{{ label() }}</span>
        <span class="break-all">{{ src() }}</span>
      </span>
    }
  `,
})
export class Illustration {
  readonly src = input.required<string>();
  readonly width = input.required<number>();
  readonly height = input.required<number>();
  /** Empty = decorative */
  readonly alt = input('');
  /** Shown in the placeholder */
  readonly label = input('Illustration');

  protected readonly missing = signal(false);
}
