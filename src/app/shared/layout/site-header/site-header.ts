import { NgOptimizedImage } from '@angular/common';
import { Component, ElementRef, input, signal, viewChild } from '@angular/core';
import { prefersReducedMotion } from '../../../core/motion/gsap';

export interface MenuLink {
  /** id of the element to scroll to */
  id: string;
  label: string;
}

/**
 * Top bar: menu button on the left, logo on the right. It sits over the top
 * of the first section and scrolls away with it. The menu is a native modal
 * <dialog>, so focus is trapped inside it and Esc closes it for free.
 */
@Component({
  selector: 'app-site-header',
  imports: [NgOptimizedImage],
  templateUrl: './site-header.html',
  styleUrl: './site-header.css',
})
export class SiteHeader {
  readonly links = input<MenuLink[]>([]);

  protected readonly open = signal(false);
  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('menu');

  protected openMenu() {
    this.dialog().nativeElement.showModal();
    this.open.set(true);
  }

  protected closeMenu() {
    this.dialog().nativeElement.close();
  }

  /** Fires for every way of closing: the X, Esc, a backdrop click or a link */
  protected onClosed() {
    this.open.set(false);
  }

  /** Click on the dark area outside the panel closes the menu */
  protected onDialogClick(event: MouseEvent) {
    if (event.target === this.dialog().nativeElement) this.closeMenu();
  }

  protected goTo(event: Event, id: string) {
    const target = document.getElementById(id);
    if (!target) return;
    event.preventDefault();
    this.closeMenu();
    target.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth', block: 'start' });
    // Move keyboard focus to the section too, so Tab continues from there
    if (!target.hasAttribute('tabindex')) target.setAttribute('tabindex', '-1');
    target.focus({ preventScroll: true });
  }
}
