import { Component, DestroyRef, ElementRef, afterNextRender, computed, inject, input, signal } from '@angular/core';
import type { ScrollTrigger as Trigger } from 'gsap/ScrollTrigger';
import { prefersReducedMotion, refreshInPageOrder, useGsap } from '../../../../core/motion/gsap';
import { Illustration } from '../../../../shared/ui/illustration/illustration';
import { PILLARS, Pillar, PillarId } from './pillars.data';

type Gsap = ReturnType<typeof useGsap>['gsap'];
type ScrollTriggerStatic = ReturnType<typeof useGsap>['ScrollTrigger'];
type Timeline = ReturnType<Gsap['timeline']>;

/** Desktop only: the pinned scroll, and where in its timeline each area starts */
interface Horizontal {
  st: Trigger;
  duration: number;
  /** mid: halfway through sliding in (the tab switches); land: fully in view (where a tab click goes) */
  starts: Map<PillarId, { mid: number; land: number }>;
}

@Component({
  selector: 'app-pillars',
  imports: [Illustration],
  templateUrl: './pillars.html',
  styleUrl: './pillars.css',
})
export class Pillars {
  readonly heading = input('Inside the four areas');
  readonly pillars = input<Pillar[]>(PILLARS);

  /** Area on screen. Until scrolling says otherwise, the first area that has content. */
  private readonly current = signal<PillarId | null>(null);
  protected readonly active = computed(
    () => this.current() ?? this.pillars().find((p) => p.slides.length)?.id ?? null,
  );

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private horizontal: Horizontal | null = null;

  constructor() {
    const destroyRef = inject(DestroyRef);

    afterNextRender(() => {
      const { gsap, ScrollTrigger } = useGsap();
      const mm = gsap.matchMedia();

      mm.add(
        {
          desktop: '(min-width: 1024px) and (prefers-reduced-motion: no-preference)',
          mobile: '(max-width: 1023.98px) and (prefers-reduced-motion: no-preference)',
          reduced: '(prefers-reduced-motion: reduce)',
        },
        (ctx) => {
          const { desktop, mobile } = ctx.conditions as Record<string, boolean>;
          if (desktop) this.animateDesktop(gsap, ScrollTrigger);
          else if (mobile) this.animateMobile(gsap, ScrollTrigger);
          // Reduced motion: nothing moves, the tabs still follow the scroll
          else this.followVertical(ScrollTrigger);

          return () => {
            this.stage().classList.remove('is-horizontal');
            this.horizontal = null;
            this.resetCounts();
          };
        },
        this.host.nativeElement,
      );

      // Fonts change text size, so re-measure the scroll positions once they load
      document.fonts?.ready.then(() => refreshInPageOrder());

      destroyRef.onDestroy(() => mm.revert());
    });
  }

  /** Tab click: bring the area's first slide into view and move focus to it */
  protected goTo(pillar: Pillar) {
    const first = pillar.slides[0];
    if (!first) return;
    const slide = this.host.nativeElement.querySelector<HTMLElement>(`#pl-${first.id}`);
    const behavior: ScrollBehavior = prefersReducedMotion() ? 'auto' : 'smooth';

    const h = this.horizontal;
    if (h) {
      // The slides move sideways, so scroll the page to the point where this area has slid in
      const t = h.starts.get(pillar.id)?.land ?? 0;
      const top = h.st.start + (t / h.duration) * (h.st.end - h.st.start);
      window.scrollTo({ top: Math.ceil(top) + 1, behavior });
    } else {
      slide?.scrollIntoView({ behavior, block: 'start' });
    }

    this.current.set(pillar.id);
    slide?.focus({ preventScroll: true });
  }

  private stage() {
    return this.host.nativeElement.querySelector<HTMLElement>('[data-anim="stage"]')!;
  }

  private slides(gsap: Gsap) {
    return gsap.utils.toArray<HTMLElement>('[data-anim="slide"]', this.host.nativeElement);
  }

  // ---- Counting number: "0.0%" -> "47.2%" ----

  /** Writes into Angular's own text node, so the binding stays intact */
  private setText(el: HTMLElement, text: string) {
    const node = el.firstChild;
    if (node?.nodeType === Node.TEXT_NODE) node.nodeValue = text;
    else el.textContent = text;
  }

  private setCount(el: HTMLElement, value: number) {
    const final = (el.dataset['countTo'] ??= el.textContent?.trim() ?? '');
    const places = final.match(/\.(\d+)/)?.[1].length ?? 0;
    this.setText(el, `${value.toFixed(places)}%`);
  }

  /** Puts every counter back to its real value */
  private resetCounts() {
    this.host.nativeElement.querySelectorAll<HTMLElement>('[data-how="count"]').forEach((el) => {
      const final = el.dataset['countTo'];
      if (final !== undefined) this.setText(el, final);
    });
  }

  // ---- Steps: every part with data-step="n" appears at step n ----

  private lastStep(slide: HTMLElement) {
    const steps = [...slide.querySelectorAll<HTMLElement>('[data-step]')].map((el) => Number(el.dataset['step']));
    return Math.max(0, ...steps);
  }

  /**
   * Hide every part, ready to appear. The HTML shows the final state by
   * default (right for no JS and reduced motion), so hiding happens here.
   * Opacity (not visibility), so screen readers can still read everything.
   */
  private hide(gsap: Gsap, slide: HTMLElement) {
    slide.querySelectorAll<HTMLElement>('[data-step]').forEach((el) => {
      switch (el.dataset['how']) {
        case 'line':
          gsap.set(el, { scaleX: 0, transformOrigin: 'left center' });
          break;
        case 'dot':
          gsap.set(el, { left: '0%', opacity: 0 });
          break;
        case 'fly':
          gsap.set(el, { opacity: 0, x: 140, y: -120, rotate: 18 });
          break;
        case 'count':
          gsap.set(el, { opacity: 0, y: 24 });
          this.setCount(el, 0);
          break;
        default:
          gsap.set(el, { opacity: 0, y: 24 });
      }
    });
  }

  /**
   * Step n of a slide. With `replace`, parts marked data-leave="n" go first
   * (desktop, where the numbered reasons share one place).
   */
  private step(gsap: Gsap, slide: HTMLElement, n: number, replace: boolean): Timeline {
    const tl = gsap.timeline({ defaults: { duration: 0.8, ease: 'power3.out' } });

    const leaving = replace ? slide.querySelectorAll(`[data-leave="${n}"]`) : [];
    if (leaving.length) tl.to(leaving, { opacity: 0, y: -24, duration: 0.5, ease: 'power2.in' }, 0);
    const from = leaving.length ? 0.35 : 0;

    slide.querySelectorAll<HTMLElement>(`[data-step="${n}"]`).forEach((el, i) => {
      const at = from + i * 0.08;
      switch (el.dataset['how']) {
        case 'line':
          tl.to(el, { scaleX: 1, duration: 0.7, ease: 'power2.inOut' }, at + 0.1);
          break;
        case 'dot':
          tl.to(el, { opacity: 1, duration: 0.2 }, at).to(
            el,
            { left: el.dataset['to'], duration: 1, ease: 'power2.out' },
            at,
          );
          break;
        case 'fly':
          tl.to(el, { opacity: 1, x: 0, y: 0, rotate: 0, duration: 1.1, ease: 'back.out(1.3)' }, at);
          break;
        case 'count': {
          const counter = { v: 0 };
          const final = parseFloat(el.dataset['countTo'] ?? '0');
          tl.to(el, { opacity: 1, y: 0 }, at).to(
            counter,
            { v: final, duration: 1.2, ease: 'power2.out', onUpdate: () => this.setCount(el, counter.v) },
            at,
          );
          break;
        }
        default:
          tl.to(el, { opacity: 1, y: 0 }, at);
      }
    });
    return tl;
  }

  // ---- Layouts ----

  /**
   * Desktop: the tabs, the card and the first slide play on their own as soon
   * as the section comes into view. Then the section sticks; scrolling plays
   * each slide's steps and slides the next one in from the right.
   */
  private animateDesktop(gsap: Gsap, ScrollTrigger: ScrollTriggerStatic) {
    const root = this.host.nativeElement;
    const section = root.querySelector('section')!;
    const track = root.querySelector('[data-anim="track"]')!;
    const tabs = root.querySelectorAll('[data-anim="tab"]');
    const card = root.querySelector('[data-anim="card"]')!;
    const slides = this.slides(gsap);
    if (!slides.length) return;

    this.stage().classList.add('is-horizontal');
    slides.forEach((s) => this.hide(gsap, s));
    gsap.set(tabs, { opacity: 0, y: -16 });
    gsap.set(card, { opacity: 0, y: 40, scale: 0.98 });

    // 1. Arrival: plays by time (not scroll) the moment the section enters the screen.
    //    The pinned timeline below never touches these parts, so the two can't fight.
    gsap
      .timeline({ scrollTrigger: { trigger: section, start: 'top 80%', once: true } })
      .to(tabs, { opacity: 1, y: 0, duration: 0.6, ease: 'power3.out', stagger: 0.06 }, 0)
      .to(card, { opacity: 1, y: 0, scale: 1, duration: 0.9, ease: 'power3.out' }, 0.1)
      .add(this.step(gsap, slides[0], 0, true), 0.35);

    // 2. Pinned and scroll-driven: each slide's steps, then the next slide slides in
    const tl = gsap.timeline({ paused: true });
    const starts: Horizontal['starts'] = new Map();

    slides.forEach((s, i) => {
      const pillar = s.dataset['pillar'] as PillarId;
      if (i === 0) {
        starts.set(pillar, { mid: 0, land: 0 });
      } else {
        const at = tl.duration() + 0.4;
        tl.to(track, { xPercent: -100 * i, duration: 1.2, ease: 'power2.inOut' }, at).add(
          this.step(gsap, s, 0, true),
          at + 0.6,
        );
        if (!starts.has(pillar)) starts.set(pillar, { mid: at + 0.6, land: at + 1.2 });
      }
      for (let n = 1; n <= this.lastStep(s); n++) tl.add(this.step(gsap, s, n, true), '+=0.4');
    });

    // Short hold on the last slide before the section scrolls away
    tl.to({}, { duration: 0.6 });

    const duration = tl.duration();
    const st = ScrollTrigger.create({
      trigger: section,
      start: 'top top',
      end: `+=${Math.round(duration * 40)}%`,
      pin: true,
      scrub: 0.6,
      anticipatePin: 1,
      animation: tl,
      onUpdate: (self) => {
        const t = self.progress * duration;
        let id = this.active();
        for (const [pid, s] of starts) if (t >= s.mid) id = pid;
        if (id && id !== this.current()) this.current.set(id);
      },
    });

    this.horizontal = { st, duration, starts };
  }

  /** Mobile: slides are listed; each plays its steps once when it comes into view. */
  private animateMobile(gsap: Gsap, ScrollTrigger: ScrollTriggerStatic) {
    this.slides(gsap).forEach((s) => {
      this.hide(gsap, s);
      const tl = gsap.timeline({ scrollTrigger: { trigger: s, start: 'top 80%', once: true } });
      tl.add(this.step(gsap, s, 0, false));
      for (let n = 1; n <= this.lastStep(s); n++) tl.add(this.step(gsap, s, n, false), '-=0.3');
    });
    this.followVertical(ScrollTrigger);
  }

  /** Listed layout: the tab of the area in the middle of the screen is the active one */
  private followVertical(ScrollTrigger: ScrollTriggerStatic) {
    this.host.nativeElement.querySelectorAll<HTMLElement>('[data-anim="pillar"]').forEach((el) => {
      const id = el.dataset['id'] as PillarId;
      ScrollTrigger.create({
        trigger: el,
        start: 'top 50%',
        end: 'bottom 50%',
        onToggle: (self) => {
          if (self.isActive) this.current.set(id);
        },
      });
    });
  }
}
