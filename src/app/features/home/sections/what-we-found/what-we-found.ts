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

  // ---- Counter ----
  // `null` = show the real value. This is the default, so the number is
  // correct with no JS, with reduced motion and for screen readers.
  private readonly current = signal<number | null>(null);
  protected readonly display = computed(() =>
    (this.current() ?? this.value()).toFixed(this.decimals()),
  );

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
          if (desktop) this.animateDesktop(gsap);
          else this.animateMobile(gsap);
          // Cleanup when the screen size changes or the component is destroyed
          return () => {
            this.current.set(null);
            this.host.nativeElement.querySelector('[data-anim="facts"]')?.classList.remove('is-stacked');
          };
        },
        this.host.nativeElement,
      );

      // Fonts change text size, so re-measure the scroll positions once they load
      document.fonts?.ready.then(() => refreshInPageOrder());

      destroyRef.onDestroy(() => mm.revert());
    });
  }

  /** Number rises while it counts up from 0 */
  private intro(gsap: ReturnType<typeof useGsap>['gsap'], tl: ReturnType<ReturnType<typeof useGsap>['gsap']['timeline']>) {
    const q = gsap.utils.selector(this.host.nativeElement);
    const counter = { v: 0 };
    this.current.set(0);

    tl.from(q('[data-anim="number"]'), { yPercent: 0, autoAlpha: 0, duration: 1, ease: 'power3.out' })
      .to(
        counter,
        { v: this.value(), duration: 1.2, ease: 'power2.out', onUpdate: () => this.current.set(counter.v) },
        '<',
      )
      .from(q('[data-anim="line"]'), { autoAlpha: 0, x: 24, duration: 0.6, ease: 'power3.out' }, '<0.3');
  }

  /**
   * Desktop: the number, caption and first row play on their own as soon as
   * the section comes into view, so it never looks empty. Then the section
   * sticks while you scroll, and Who, Where, What slide up through one row.
   */
  private animateDesktop(gsap: ReturnType<typeof useGsap>['gsap']) {
    const root = this.host.nativeElement;
    const section = root.querySelector('section');
    const q = gsap.utils.selector(root);
    const list = root.querySelector('[data-anim="facts"]')!;
    const facts = q('[data-anim="fact"]');

    list.classList.add('is-stacked');
    // Opacity (not visibility), so screen readers can still read every row
    gsap.set(facts, { yPercent: 100, opacity: 0 });

    // 1. Intro: plays by time (not scroll) the moment the section enters the screen
    const intro = gsap.timeline({ scrollTrigger: { trigger: section, start: 'top 80%', once: true } });
    this.intro(gsap, intro);
    intro.to(facts[0], { yPercent: 0, opacity: 1, duration: 0.6, ease: 'power3.out' }, '<0.2');

    // 2. Pinned and scroll-driven: swap the rows
    const tl = gsap.timeline({
      scrollTrigger: {
        trigger: section,
        start: 'top top',
        end: `+=${facts.length * 70}%`,
        pin: true,
        scrub: 0.6,
        anticipatePin: 1,
      },
    });

    // Short hold on the first row before it moves
    tl.to({}, { duration: 0.8 });

    for (let i = 1; i < facts.length; i++) {
      // Fixed start values, so this never fights the intro if you scroll fast
      tl.fromTo(
        facts[i - 1],
        { yPercent: 0, opacity: 1 },
        { yPercent: -100, opacity: 0, duration: 0.6, ease: 'power2.inOut', immediateRender: false },
        i === 1 ? '>' : '+=0.8',
      ).to(facts[i], { yPercent: 0, opacity: 1, duration: 0.6, ease: 'power2.inOut' }, '<');
    }

    // Short hold on the last row before the section scrolls away
    tl.to({}, { duration: 0.6 });
  }

  /** Mobile: no sticking; everything plays once as it comes into view. */
  private animateMobile(gsap: ReturnType<typeof useGsap>['gsap']) {
    const root = this.host.nativeElement;
    const q = gsap.utils.selector(root);

    const tl = gsap.timeline({ scrollTrigger: { trigger: root.querySelector('section'), start: 'top 80%', once: true } });
    this.intro(gsap, tl);

    gsap.from(q('[data-anim="fact"]'), {
      autoAlpha: 0,
      y: 24,
      duration: 0.7,
      ease: 'power3.out',
      stagger: 0.12,
      scrollTrigger: { trigger: q('[data-anim="facts"]')[0], start: 'top 85%', once: true },
    });
  }
}
