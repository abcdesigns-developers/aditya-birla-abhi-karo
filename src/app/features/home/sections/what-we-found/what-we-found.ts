import {
  Component,
  DestroyRef,
  ElementRef,
  afterNextRender,
  computed,
  inject,
  input,
  signal,
} from '@angular/core';
import { refreshInPageOrder, useGsap } from '../../../../core/motion/gsap';

export interface StudyFact {
  icon: 'who' | 'where' | 'what';
  label: string;
  value: number;
  unit: string;
  description: string;
}

type Gsap = ReturnType<typeof useGsap>['gsap'];

@Component({
  selector: 'app-what-we-found',
  templateUrl: './what-we-found.html',
  styleUrl: './what-we-found.css',
})
export class WhatWeFound {
  // ---- Content (inputs, so the parent can change the text) ----
  readonly eyebrow = input('What we found');
  readonly value = input(55.2);
  readonly decimals = input(1);
  readonly title = input('The intent-action gap');
  readonly description = input('how often people fall short of their own health goals');

  readonly facts = input<StudyFact[]>([
    {
      icon: 'who',
      label: 'Who',
      value: 2635,
      unit: 'respondents',
      description: 'Respondents with annual income of INR 7 lakhs and above',
    },
    {
      icon: 'where',
      label: 'Where',
      value: 113,
      unit: 'cities and towns',
      description: 'Across 113 cities and towns',
    },
    {
      icon: 'what',
      label: 'What',
      value: 1,
      unit: 'question',
      description: 'Why the healthy life we plan is not the one we live',
    },
  ]);

  private readonly numberFormat = new Intl.NumberFormat('en-IN');
  protected format(n: number): string {
    return this.numberFormat.format(n);
  }

  // ---- Counters ----
  // `null` = show the real values. This is the default, so the numbers are
  // correct with no JS and with reduced motion. Screen readers always get the
  // real values from sr-only copies; the counting text is aria-hidden.
  private readonly current = signal<number | null>(null);
  protected readonly display = computed(() =>
    (this.current() ?? this.value()).toFixed(this.decimals()),
  );

  /** What each fact's number shows while it counts up (`null` = its real value) */
  private readonly factCounts = signal<(number | null)[]>([]);
  protected factDisplay(i: number, fact: StudyFact): string {
    return this.format(Math.round(this.factCounts()[i] ?? fact.value));
  }

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

  constructor() {
    const destroyRef = inject(DestroyRef);

    // Runs only in the browser, after the HTML is on the page.
    afterNextRender(() => {
      const { gsap } = useGsap();
      const mm = gsap.matchMedia();

      // Each rule runs only while its media query matches. If the user
      // prefers reduced motion, neither matches and nothing animates.
      mm.add(
        {
          desktop: '(min-width: 1024px) and (prefers-reduced-motion: no-preference)',
          mobile: '(max-width: 1023.98px) and (prefers-reduced-motion: no-preference)',
        },
        (ctx) => {
          const { desktop } = ctx.conditions as { desktop: boolean };
          this.animate(gsap, desktop);
          // Cleanup when the screen size changes or the component is destroyed
          return () => {
            this.current.set(null);
            this.factCounts.set([]);
          };
        },
        this.host.nativeElement,
      );

      // Fonts change text size, so re-measure the scroll positions once they load
      document.fonts?.ready.then(() => refreshInPageOrder());

      destroyRef.onDestroy(() => mm.revert());
    });
  }

  /**
   * 1. The big number rises and counts up, then the caption follows line by line.
   * 2. The Who / Where / What rows come in one after another: the rule under each
   *    draws across, the icon draws itself, the number counts up and the text rises.
   * On desktop the big number also drifts up a little as the section scrolls by.
   */
  private animate(gsap: Gsap, desktop: boolean) {
    const root = this.host.nativeElement;
    const q = gsap.utils.selector(root);
    const section = root.querySelector('section');

    // ---- 1. Big number + caption ----
    const counter = { v: 0 };
    this.current.set(0);

    gsap
      .timeline({ scrollTrigger: { trigger: section, start: 'top 80%', once: true } })
      .from(q('[data-anim="number"]'), {
        autoAlpha: 0,
        yPercent: 35,
        scale: 0.92,
        transformOrigin: '0% 100%',
        duration: 1.2,
        ease: 'expo.out',
      })
      .to(
        counter,
        { v: this.value(), duration: 1.6, ease: 'power3.out', onUpdate: () => this.current.set(counter.v) },
        '<',
      )
      .from(
        q('[data-anim="line"] > *'),
        { autoAlpha: 0, y: 24, duration: 0.8, ease: 'power3.out', stagger: 0.12 },
        '<0.35',
      );

    if (desktop) {
      // Gentle parallax; uses `y` (pixels) so it adds to the intro's yPercent instead of fighting it
      gsap.to(q('[data-anim="number"]'), {
        y: -40,
        ease: 'none',
        scrollTrigger: { trigger: section, start: 'top bottom', end: 'bottom top', scrub: true },
      });
    }

    // ---- 2. Facts ----
    const list = q('[data-anim="facts"]')[0];
    const rows = q('[data-anim="fact"]');
    const facts = this.facts();
    this.factCounts.set(facts.map(() => 0));

    gsap.set(list, { '--rule-top': 0 });
    gsap.set(rows, { '--rule': 0 });

    const tl = gsap.timeline({
      defaults: { ease: 'power3.out' },
      scrollTrigger: { trigger: list, start: desktop ? 'top 85%' : 'top 90%', once: true },
    });
    tl.to(list, { '--rule-top': 1, duration: 0.9, ease: 'power2.inOut' }, 0);

    rows.forEach((row, i) => {
      const r = gsap.utils.selector(row);
      const at = 0.2 + i * 0.25;
      // Shapes that draw: pathLength="1" in the template makes 1 = the whole outline
      const strokes = r('[pathLength]');
      gsap.set(strokes, { strokeDasharray: 1, strokeDashoffset: 1 });

      const n = { v: 0 };
      const target = facts[i]?.value ?? 0;

      tl.to(row, { '--rule': 1, duration: 0.9, ease: 'power2.inOut' }, at)
        .to(strokes, { strokeDashoffset: 0, duration: 1, ease: 'power2.inOut', stagger: 0.1 }, at)
        .from(r('[data-anim="icon-fade"]'), { autoAlpha: 0, duration: 0.6 }, at + 0.5)
        .from(r('[data-anim="label"]'), { autoAlpha: 0, x: -16, duration: 0.6 }, at + 0.1)
        .from(r('[data-anim="value"]'), { autoAlpha: 0, yPercent: 40, duration: 0.8 }, at + 0.15)
        .to(
          n,
          {
            v: target,
            duration: 1.4,
            onUpdate: () => this.factCounts.update((all) => all.map((c, j) => (j === i ? n.v : c))),
          },
          at + 0.15,
        )
        .from(r('[data-anim="unit"]'), { autoAlpha: 0, x: -10, duration: 0.6 }, at + 0.4)
        .from(r('[data-anim="desc"]'), { autoAlpha: 0, y: 20, duration: 0.8 }, at + 0.3);
    });
  }
}
