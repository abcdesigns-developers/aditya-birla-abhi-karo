import { Component, DestroyRef, ElementRef, afterNextRender, inject, input, signal } from '@angular/core';
import type { ScrollTrigger as Trigger } from 'gsap/ScrollTrigger';
import { prefersReducedMotion, refreshInPageOrder, useGsap } from '../../../../core/motion/gsap';
import { Illustration } from '../../../../shared/ui/illustration/illustration';
import { CLOSED_SCALE, INTRO_OFFSETS, KEY_FINDINGS, OPEN_OFFSETS, toParts } from './key-findings.data';

type Gsap = ReturnType<typeof useGsap>['gsap'];

/** Where one card sits in a step: offset from the row's middle (px), size, and which face is up */
interface Place {
  x: number;
  y: number;
  scale: number;
  turned: boolean;
  z: number;
}

/**
 * "What we found": five finding cards.
 *
 * Desktop: a row of cards. Every card is laid out at its OPEN size; a closed card is
 * the same card shown smaller (CLOSED_SCALE), so nothing re-wraps or jumps while it grows.
 * The section sticks while you scroll: first the row of all five, then each card in turn
 * slides to the middle, grows and turns over to show the evidence (the one before turns
 * back). The scroll drives one GSAP timeline, so the cards always match the scroll position.
 * With reduced motion the section does not stick: clicking a card turns it over at once.
 * Phones (and no JS): the cards are listed, each showing its picture and evidence.
 */
@Component({
  selector: 'app-key-findings',
  imports: [Illustration],
  templateUrl: './key-findings.html',
  styleUrl: './key-findings.css',
})
export class KeyFindings {
  readonly heading = input('What we found:');

  protected readonly cards = KEY_FINDINGS.map((f) => ({ ...f, parts: toParts(f.body) }));

  /** Open card in the desktop row (for aria-pressed); -1: none yet */
  protected readonly active = signal(-1);

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  /** Desktop with motion: the pinned scroll that opens the cards */
  private st: Trigger | null = null;
  /** Desktop with reduced motion: puts the row in a step at once */
  private jump: ((step: number) => void) | null = null;

  constructor() {
    const destroyRef = inject(DestroyRef);

    afterNextRender(() => {
      const { gsap, ScrollTrigger } = useGsap();
      const mm = gsap.matchMedia();
      destroyRef.onDestroy(() => mm.revert());

      mm.add(
        { desktop: '(min-width: 1024px)', motion: '(prefers-reduced-motion: no-preference)' },
        (ctx) => {
          const { desktop, motion } = ctx.conditions as Record<string, boolean>;
          const root = this.host.nativeElement;
          const stage = root.querySelector<HTMLElement>('[data-anim="stage"]')!;
          const cards = gsap.utils.toArray<HTMLElement>('[data-anim="card"]', root);
          const flips = cards.map((c) => c.querySelector<HTMLElement>('[data-anim="flip"]')!);

          if (!desktop) {
            // Phones: the cards rise in as they are reached
            if (motion) {
              cards.forEach((card) =>
                gsap.from(card, {
                  autoAlpha: 0,
                  y: 40,
                  duration: 0.8,
                  ease: 'power3.out',
                  scrollTrigger: { trigger: card, start: 'top 85%', once: true },
                }),
              );
            }
            return;
          }

          stage.classList.add('is-row');
          gsap.set(cards, { xPercent: -50, yPercent: -50 });
          this.apply(gsap, cards, flips, -1);
          this.active.set(-1);

          if (motion) this.animate(gsap, ScrollTrigger, root, cards, flips);
          else {
            this.jump = (step) => {
              this.apply(gsap, cards, flips, step);
              this.active.set(step);
            };
            const onResize = () => this.apply(gsap, cards, flips, this.active());
            window.addEventListener('resize', onResize);
            return () => {
              window.removeEventListener('resize', onResize);
              stage.classList.remove('is-row');
              this.jump = null;
            };
          }

          return () => {
            stage.classList.remove('is-row');
            this.st = null;
          };
        },
        this.host.nativeElement,
      );

      refreshInPageOrder();
    });
  }

  /** Card clicked: go to the scroll point where it is open (or, without the scroll, open it at once) */
  protected open(i: number) {
    if (this.st) {
      const top = this.st.labelToScroll(`open-${i}`);
      window.scrollTo({ top: Math.ceil(top) + 1, behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
    } else {
      if (this.jump) this.jump(i);
      else this.active.set(i);
    }
  }

  /**
   * Where every card sits when card `open` is open (-1: none, the row is centred on the middle card).
   * Measured from the cards themselves, so it follows the screen size.
   */
  private places(cards: HTMLElement[], open: number): Place[] {
    const full = cards[0]?.offsetWidth ?? 0;
    const closed = full * CLOSED_SCALE;
    const gap = full * 0.07;
    const widths = cards.map((_, k) => (k === open ? full : closed));

    const centres: number[] = [];
    let x = 0;
    widths.forEach((w) => {
      centres.push(x + w / 2);
      x += w + gap;
    });
    const anchor = open < 0 ? Math.floor(cards.length / 2) : open;
    const shift = centres[anchor];

    return cards.map((_, k) => {
      const far = Math.abs(k - (open < 0 ? anchor : open));
      const offset = open < 0 ? (INTRO_OFFSETS[k] ?? 0) : OPEN_OFFSETS[Math.min(far, OPEN_OFFSETS.length - 1)];
      return {
        x: centres[k] - shift,
        y: offset * closed,
        scale: k === open ? 1 : CLOSED_SCALE,
        turned: k === open,
        z: k === open ? 10 : 5 - far,
      };
    });
  }

  /** Puts the row in a step at once */
  private apply(gsap: Gsap, cards: HTMLElement[], flips: HTMLElement[], open: number) {
    this.places(cards, open).forEach((p, k) => {
      gsap.set(cards[k], { x: p.x, y: p.y, scale: p.scale, zIndex: p.z });
      gsap.set(flips[k], { rotateY: p.turned ? 180 : 0 });
    });
  }

  private animate(
    gsap: Gsap,
    ScrollTrigger: ReturnType<typeof useGsap>['ScrollTrigger'],
    root: HTMLElement,
    cards: HTMLElement[],
    flips: HTMLElement[],
  ) {
    // The row rises in, card by card (on the inner part: the card itself is placed by the timeline)
    gsap.from(flips, {
      autoAlpha: 0,
      y: 60,
      duration: 0.9,
      ease: 'power3.out',
      stagger: 0.1,
      scrollTrigger: { trigger: root, start: 'top 70%', once: true },
    });

    const tl = gsap.timeline({ defaults: { ease: 'power2.inOut' } });
    tl.addLabel('open--1', 0);

    cards.forEach((_, step) => {
      const at = step === 0 ? 0.4 : '+=0.5';
      tl.addLabel(`move-${step}`, at);
      cards.forEach((card, k) => {
        // Function values: measured again whenever ScrollTrigger refreshes (e.g. on resize)
        tl.to(
          card,
          {
            x: () => this.places(cards, step)[k].x,
            y: () => this.places(cards, step)[k].y,
            scale: () => this.places(cards, step)[k].scale,
            zIndex: () => this.places(cards, step)[k].z,
            duration: 1,
          },
          `move-${step}`,
        );
      });
      // The card arriving turns over to its evidence; the one leaving turns back to its picture
      tl.to(flips[step], { rotateY: 180, duration: 0.9, ease: 'power2.inOut' }, `move-${step}+=0.1`);
      if (step > 0) tl.to(flips[step - 1], { rotateY: 0, duration: 0.8, ease: 'power2.inOut' }, `move-${step}`);
      tl.addLabel(`open-${step}`);
    });
    // Short hold on the last card before the section scrolls away
    tl.to({}, { duration: 0.5 });

    const opens = cards.map((_, i) => `open-${i}`);
    this.st = ScrollTrigger.create({
      trigger: root.querySelector('section'),
      start: 'top top',
      end: `+=${cards.length * 90}%`,
      pin: true,
      anticipatePin: 1,
      scrub: 0.6,
      animation: tl,
      invalidateOnRefresh: true,
      snap: { snapTo: [0, ...opens.map((l) => tl.labels[l] / tl.duration())], duration: { min: 0.2, max: 0.6 }, delay: 0.1 },
      onUpdate: () => {
        // For aria-pressed only: the last card whose open point has been reached
        const t = tl.time();
        let open = -1;
        opens.forEach((l, i) => {
          if (t >= tl.labels[l] - 0.3) open = i;
        });
        if (open !== this.active()) this.active.set(open);
      },
    });
  }
}
