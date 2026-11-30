import { Component, DestroyRef, ElementRef, afterNextRender, inject, input, signal } from '@angular/core';
import type { ScrollTrigger as Trigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import { prefersReducedMotion, refreshInPageOrder, useGsap } from '../../../../core/motion/gsap';
import { type Pic, PlacedPic } from '../../../../shared/ui/placed-pic/placed-pic';

type SceneId = 'obesity' | 'access' | 'work' | 'mind';

interface Scene {
  id: SceneId;
  /** Name shown on the scene's line when hovered */
  short: string;
  title: string;
  /** Second line of the title, in regular weight */
  subtitle?: string;
  body: string;
  /** Extra paragraph that appears with the second step of the scene */
  later?: string;
}

interface Body {
  label: string;
  before: string;
  after: string;
  bg: string;
  from: Pic;
  to: Pic;
}

/** A scene picture's two steps */
interface Pair {
  before: Pic;
  after: Pic;
}

/*
 * ============================================================================
 *  EVERY IMAGE IN THIS SECTION: file, size and position.
 *
 *  src            the file in /public
 *  width, height  the file's real pixel size (keeps its proportions; leave as is
 *                 unless you swap the file)
 *  w              shown width,  % of its card/frame's width
 *  h              shown height, % of its card/frame's height
 *                 Give one of w / h and the other follows the drawing's shape.
 *                 Give both and the drawing fits inside that box.
 *  top            % of the card/frame's height from its TOP edge
 *  bottom         % of the card/frame's height from its BOTTOM edge
 *  left           % of the card/frame's width from its LEFT edge
 *  right          % of the card/frame's width from its RIGHT edge
 *
 *  Use top OR bottom (neither = centred vertically) and left OR right
 *  (neither = centred horizontally). Negative values let a drawing step out of
 *  its card/frame on that side, e.g. top: -16 pokes 16% out above the frame.
 *
 *  Examples:
 *    { ..., h: 120, bottom: 0, right: 5 }    sits on the bottom edge, 5% in from the right
 *    { ..., w: 90, top: -10 }                 pokes 10% out above, centred horizontally
 * ============================================================================
 */

/** Scene 1: the two body cards */
const BODY_PICS = {
  womanBefore: { src: '/images/why-now/1.png', width: 142, height: 560, top: 5, h: 119 },
  womanAfter: { src: '/images/why-now/3.png', width: 172, height: 582, top: 5, h: 119 },
  manBefore: { src: '/images/why-now/2.png', width: 207, height: 583, top: 5, h: 119 },
  manAfter: { src: '/images/why-now/4.png', width: 207, height: 572, top: 5, h: 119 },
} satisfies Record<string, Pic>;

/** Scene 2: the rural / urban cards */
const REGION_PICS = {
  rural: { src: '/images/why-now/5.png', width: 564, height: 590, w: 90, h: 90 },
  urban: { src: '/images/why-now/6.png', width: 438, height: 550, w: 90, h: 90 },
} satisfies Record<string, Pic>;

/** Scene 3: check-up, then the phone at bedtime (in the rounded frame) */
const WORK_PICS: Pair = {
  before: { src: '/images/why-now/7.png', width: 330, height: 504, top: 0, h: 120 },
  // Inside the red circle (moves with it) and cropped to it: its %s are of the CIRCLE, not the frame.
  // The bottom runs past the circle and is cut off, as in the report.
  after: { src: '/images/why-now/8.png', width: 559, height: 581, top: 12, w: 94 },
};

/** Scene 4: the man at his desk, then with the pressures around him (in the rounded frame) */
const MIND_PICS: Pair = {
  // 8% in from the frame's left edge
  before: { src: '/images/why-now/9.png', width: 300, height: 400, top: 11, h: 90, right: 20 },
  // 5% in from the frame's right edge
  after: { src: '/images/why-now/10.png', width: 680, height: 438, top: 0, w: 88, right: 5 },
};

type Gsap = ReturnType<typeof useGsap>['gsap'];
type ScrollTriggerStatic = ReturnType<typeof useGsap>['ScrollTrigger'];
type Timeline = ReturnType<Gsap['timeline']>;
type Vars = Record<string, unknown>;

@Component({
  selector: 'app-why-now',
  imports: [PlacedPic],
  templateUrl: './why-now.html',
  styleUrl: './why-now.css',
})
export class WhyNow {
  readonly heading = input('Why this report now?');

  /** Scene 1: obesity, NFHS-5 -> NFHS-6 (pictures: BODY_PICS above) */
  protected readonly bodies: Body[] = [
    {
      label: 'Woman',
      before: '24.0%',
      after: '30.7%',
      bg: 'bg-red',
      from: BODY_PICS.womanBefore,
      to: BODY_PICS.womanAfter,
    },
    {
      label: 'Man',
      before: '22.9%',
      after: '27.3%',
      bg: 'bg-red-deep',
      from: BODY_PICS.manBefore,
      to: BODY_PICS.manAfter,
    },
  ];

  /** Scene 2: people with any health scheme, 2017-18 -> 2025 (pictures: REGION_PICS above) */
  protected readonly regions = [
    { label: 'Rural India', before: '14.1%', after: '47.4%', pic: REGION_PICS.rural },
    { label: 'Urban India', before: '19.1%', after: '44.3%', pic: REGION_PICS.urban },
  ];

  /** Scenes 3 and 4 (pictures: WORK_PICS / MIND_PICS above) */
  protected readonly work = WORK_PICS;
  protected readonly mind = MIND_PICS;

  protected readonly scenes: Scene[] = [
    {
      id: 'obesity',
      short: 'Lifestyle diseases',
      title: 'Lifestyle diseases are rising.',
      subtitle: 'Outcomes are moving the wrong way.',
      body: 'Obesity rose from 24.0% to 30.7% of women, and from 22.9% to 27.3% of men, between NFHS-5 and NFHS-6.',
    },
    {
      id: 'access',
      short: 'Access to care',
      title: 'Access is improving faster than habits.',
      body: 'People with any health scheme rose from 14.1% to 47.4% in rural India and from 19.1% to 44.3% in urban India between 2017-18 and 2025. Cover is spreading; the habits that keep people out of hospital are not.',
    },
    {
      id: 'work',
      short: 'Work and screens',
      title: 'Work and screens now shape the day.',
      body: 'Under the new labour code, every employee is entitled to a free annual health check-up.',
      later:
        'At the same time, in one 2026 survey, 87.6% use a phone before bed. The job and the phone are now part of the health story.',
    },
    {
      id: 'mind',
      short: 'The mind',
      title: 'The mind is entering the national agenda.',
      body: 'A second National Mental Health Survey is under way across all states. Everyday stress still has no national measure.',
    },
  ];

  /** Scene on screen (desktop); its line is marked as current */
  protected readonly activeScene = signal(0);

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

  /** Desktop only: the scroll-driven timeline, and the time in it at which each scene is fully in */
  private nav: { st: Trigger; duration: number; lands: number[] } | null = null;

  constructor() {
    const destroyRef = inject(DestroyRef);

    afterNextRender(() => {
      const { gsap, ScrollTrigger } = useGsap();
      gsap.registerPlugin(SplitText);
      const mm = gsap.matchMedia();
      let destroyed = false;
      destroyRef.onDestroy(() => {
        destroyed = true;
        mm.revert();
      });

      // Titles are split into lines, so wait for the web font: lines measured in the fallback font break wrongly
      const fontsReady = document.fonts?.ready ?? Promise.resolve();
      fontsReady.then(() => {
        if (destroyed) return;

        // No rule matches with reduced motion: every scene then simply shows its final state.
        mm.add(
          {
            desktop: '(min-width: 1024px) and (prefers-reduced-motion: no-preference)',
            mobile: '(max-width: 1023.98px) and (prefers-reduced-motion: no-preference)',
          },
          (ctx) => {
            const { desktop } = ctx.conditions as { desktop: boolean };
            this.split();
            if (desktop) this.animateDesktop(gsap, ScrollTrigger);
            else this.animateMobile(gsap);
            return () => {
              this.stage()?.classList.remove('is-stacked');
              this.resetCounts();
              this.nav = null;
              this.activeScene.set(0);
            };
          },
          this.host.nativeElement,
        );

        refreshInPageOrder();
      });
    });
  }

  /** Scene line clicked: scroll to the point where that scene has fully come in */
  protected goToScene(i: number) {
    const nav = this.nav;
    const land = nav?.lands[i];
    if (!nav || land === undefined) return;
    const { st, duration } = nav;
    const top = st.start + (land / duration) * (st.end - st.start);
    window.scrollTo({ top: Math.ceil(top) + 1, behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
  }

  private stage() {
    return this.host.nativeElement.querySelector<HTMLElement>('[data-anim="stage"]');
  }

  /**
   * Heading into words, scene titles into masked lines. Made inside the
   * matchMedia context, so they are undone with it.
   */
  private split() {
    const root = this.host.nativeElement;
    SplitText.create(root.querySelector('[data-anim="heading"]'), { type: 'words', wordsClass: 'why-word' });
    SplitText.create(root.querySelectorAll('[data-anim="title"]'), {
      type: 'lines',
      mask: 'lines',
      linesClass: 'why-line',
    });
  }

  private headingWords() {
    return this.host.nativeElement.querySelectorAll('[data-anim="heading"] .why-word');
  }

  // ---- Helpers: not every scene has every part, and GSAP warns about empty targets ----

  private setIn(gsap: Gsap, scene: Element) {
    const q = gsap.utils.selector(scene);
    return (selector: string, vars: Vars) => {
      const targets = q(selector);
      if (targets.length) gsap.set(targets, vars);
    };
  }

  private tweenIn(gsap: Gsap, scene: Element, tl: Timeline) {
    const q = gsap.utils.selector(scene);
    return (selector: string, vars: Vars, at: number) => {
      const targets = q(selector);
      if (targets.length) tl.to(targets, vars, at);
    };
  }

  // ---- Counting numbers: "24.0%" counts up to "30.7%" ----

  /** Writes into Angular's own text node, so the binding stays intact */
  private setText(el: HTMLElement, text: string) {
    const node = el.firstChild;
    if (node?.nodeType === Node.TEXT_NODE) node.nodeValue = text;
    else el.textContent = text;
  }

  private decimals(text: string) {
    return text.match(/\.(\d+)/)?.[1].length ?? 0;
  }

  /** Puts every counter back to its real (final) value */
  private resetCounts() {
    this.host.nativeElement.querySelectorAll<HTMLElement>('[data-count]').forEach((el) => {
      const final = el.dataset['countTo'];
      if (final !== undefined) this.setText(el, final);
    });
  }

  // ---- A scene's two steps: before -> after ----

  /**
   * Put a scene in its first step. The HTML shows the final step by default
   * (right for no JS and reduced motion), so the "before" parts are switched on here.
   */
  private setBefore(gsap: Gsap, scene: Element) {
    const set = this.setIn(gsap, scene);
    set('[data-state="before"]', { opacity: 1 });
    set('[data-state="after"]', { opacity: 0 });
    set('[data-state="after"][data-slide]', { yPercent: 60 });
    set('[data-state="after"][data-pop]', { scale: 0.94 });
    set('[data-state="after"][data-rise]', { y: 16 });
    // Circle starts centred, then slides right with the change
    set('[data-anim="circle"][data-shift]', { xPercent: -33 });

    // Numbers show the old figure
    scene.querySelectorAll<HTMLElement>('[data-count]').forEach((el) => {
      el.dataset['countTo'] ??= el.textContent?.trim() ?? '';
      const from = parseFloat(el.dataset['count'] ?? '0');
      this.setText(el, `${from.toFixed(this.decimals(el.dataset['countTo']))}%`);
    });

    // Tinted parts start in ink and turn red with the change
    const ink = getComputedStyle(scene).color;
    scene.querySelectorAll<HTMLElement>('[data-tint]').forEach((el) => {
      const prop = el.dataset['tint'] === 'bg' ? 'backgroundColor' : 'color';
      el.dataset['tintTo'] ??= getComputedStyle(el)[prop];
      gsap.set(el, { [prop]: ink });
    });
  }

  /** The scene's change: bodies get heavier, numbers count up, new things appear */
  private morph(gsap: Gsap, scene: Element) {
    const tl = gsap.timeline({ defaults: { duration: 1, ease: 'power2.inOut' } });
    const to = this.tweenIn(gsap, scene, tl);

    to('[data-state="before"]', { opacity: 0 }, 0);
    to('[data-state="before"][data-slide]', { yPercent: -60 }, 0);
    to('[data-state="after"]', { opacity: 1 }, 0);
    to('[data-state="after"][data-slide]', { yPercent: 0 }, 0);
    to('[data-state="after"][data-pop]', { scale: 1, ease: 'back.out(1.6)' }, 0.1);
    to('[data-state="after"][data-rise]', { y: 0, ease: 'power3.out' }, 0.2);
    to('[data-anim="circle"][data-shift]', { xPercent: 0 }, 0);

    scene.querySelectorAll<HTMLElement>('[data-count]').forEach((el) => {
      const final = el.dataset['countTo'] ?? '';
      const places = this.decimals(final);
      const n = { v: parseFloat(el.dataset['count'] ?? '0') };
      tl.to(
        n,
        { v: parseFloat(final), ease: 'power1.inOut', onUpdate: () => this.setText(el, `${n.v.toFixed(places)}%`) },
        0,
      );
    });

    scene.querySelectorAll<HTMLElement>('[data-tint]').forEach((el) => {
      const prop = el.dataset['tint'] === 'bg' ? 'backgroundColor' : 'color';
      tl.to(el, { [prop]: el.dataset['tintTo'] }, 0);
    });
    return tl;
  }

  // ---- Arriving and leaving ----

  /** Ready to arrive: title lines below their masks, picture parts lowered and hidden */
  private setHidden(gsap: Gsap, scene: Element) {
    const set = this.setIn(gsap, scene);
    set('[data-anim="title"] .why-line', { yPercent: 110 });
    set('[data-anim="body"]', { autoAlpha: 0, y: 24 });
    set('[data-enter]', { autoAlpha: 0, y: 48, scale: 0.97 });
    set('[data-draw]', { scaleX: 0 });
    set('[data-anim="circle"]', { scale: 0 });
  }

  /** Title lines rise out of their masks, then the paragraph follows */
  private enterCopy(gsap: Gsap, scene: Element) {
    const tl = gsap.timeline();
    const to = this.tweenIn(gsap, scene, tl);
    to('[data-anim="title"] .why-line', { yPercent: 0, duration: 0.9, ease: 'expo.out', stagger: 0.08 }, 0);
    to('[data-anim="body"]', { autoAlpha: 1, y: 0, duration: 0.8, ease: 'power3.out' }, 0.25);
    return tl;
  }

  /** Picture parts arrive one after another; the bracket draws and the circle grows */
  private enterVisual(gsap: Gsap, scene: Element) {
    const tl = gsap.timeline();
    const to = this.tweenIn(gsap, scene, tl);
    to('[data-enter]', { autoAlpha: 1, y: 0, scale: 1, duration: 0.9, ease: 'power3.out', stagger: 0.12 }, 0);
    to('[data-draw]', { scaleX: 1, duration: 0.7, ease: 'power2.inOut' }, 0.2);
    to('[data-anim="circle"]', { scale: 1, duration: 0.9, ease: 'back.out(1.4)' }, 0.25);
    return tl;
  }

  /** Everything lifts out: title lines up behind their masks, the rest fades upwards */
  private leave(gsap: Gsap, scene: Element) {
    const tl = gsap.timeline({ defaults: { duration: 0.5, ease: 'power2.in' } });
    const to = this.tweenIn(gsap, scene, tl);
    to('[data-anim="title"] .why-line', { yPercent: -110, stagger: 0.04 }, 0);
    to('[data-anim="body"], [data-anim="copy"] [data-state="after"]', { autoAlpha: 0, y: -20 }, 0.05);
    to('[data-enter]', { autoAlpha: 0, y: -40, scale: 0.98, stagger: 0.06 }, 0);
    // The bracket sits outside the [data-enter] parts, so it has to be taken away on its own
    to('[data-draw]', { scaleX: 0 }, 0);
    return tl;
  }

  // ---- Layouts ----

  /** Desktop: the section sticks; each scene plays its change, then hands over to the next. */
  private animateDesktop(gsap: Gsap, ScrollTrigger: ScrollTriggerStatic) {
    const root = this.host.nativeElement;
    const section = root.querySelector('section');
    const stage = this.stage()!;
    const scenes = gsap.utils.toArray<HTMLElement>('[data-anim="scene"]', root);
    const fills = gsap.utils.toArray<HTMLElement>('[data-anim="progress"]', root);
    const words = this.headingWords();

    stage.classList.add('is-stacked');
    gsap.set(fills, { scaleX: 0 });
    gsap.set(words, { autoAlpha: 0, y: 30 });
    scenes.forEach((s) => {
      this.setBefore(gsap, s);
      this.setHidden(gsap, s);
    });

    // 1. Arrival, while the section scrolls up to the top: heading word by word, then the first scene
    const arrival = gsap
      .timeline()
      .to(words, { autoAlpha: 1, y: 0, duration: 0.8, ease: 'power3.out', stagger: 0.07 }, 0)
      .add(this.enterCopy(gsap, scenes[0]), 0.3)
      .add(this.enterVisual(gsap, scenes[0]), 0.4);

    // 2. While pinned: one change + one hand-over per scene
    const tl = gsap.timeline();
    const starts = [0];
    const lands: number[] = [];
    // When each scene's title starts rising in: from then on its line is the current one
    const arrives = [0];
    scenes.forEach((s, i) => {
      if (i > 0) {
        starts.push(tl.duration() + 0.5);
        const copy = this.enterCopy(gsap, s);
        tl.add(this.leave(gsap, scenes[i - 1]), '+=0.5')
          .add(copy, '>-0.15')
          .add(this.enterVisual(gsap, s), '<0.1');
        arrives.push(copy.startTime());
      }
      // Fully in, before its change plays: where a click on its line lands
      lands.push(tl.duration());
      tl.add(this.morph(gsap, s), '+=0.5');
    });

    // Short hold on the last scene before the section scrolls away
    tl.to({}, { duration: 0.6 });

    // Progress bar: each segment fills while its scene is on screen
    const total = tl.duration();
    fills.forEach((fill, i) => {
      const start = starts[i] ?? total;
      tl.to(fill, { scaleX: 1, ease: 'none', duration: (starts[i + 1] ?? total) - start }, start);
    });

    // Both parts play on ONE scrubbed timeline. With two, scrolling fast (or jumping) let the
    // arrival finish last and switch the first scene back on underneath the later ones.
    // Each part gets timeline time in proportion to the scroll distance it plays over.
    const arriveDistance = 75; // % of the screen: from "top 75%" up to "top top"
    const pinnedDistance = (scenes.length * 2 - 1) * 70;
    arrival.duration((total * arriveDistance) / pinnedDistance);
    const all = gsap.timeline({ paused: true }).add(arrival).add(tl);

    // The pin only holds the section in place; the timeline above is driven separately
    ScrollTrigger.create({
      trigger: section,
      start: 'top top',
      end: `+=${pinnedDistance}%`,
      pin: true,
      anticipatePin: 1,
    });
    // Times in the whole timeline: the pinned part starts after the arrival.
    // (Read its start, not arrival.duration(): that ignores the arrival's squeeze above.)
    const offset = tl.startTime();
    const duration = all.duration();
    const at = lands.map((land) => offset + land);
    // A scene counts as current from the moment its title starts rising in
    const from = arrives.map((arrive, i) => (i === 0 ? 0 : offset + arrive));

    // Follow the timeline itself, not the scroll position: the scrub trails the scroll a little,
    // so this keeps the open line in step with the scene actually on screen.
    all.eventCallback('onUpdate', () => {
      const t = all.time();
      const current = from.reduce((found, f, i) => (t >= f ? i : found), 0);
      if (current !== this.activeScene()) this.activeScene.set(current);
    });

    const st = ScrollTrigger.create({
      trigger: section,
      start: 'top 75%',
      end: `+=${arriveDistance + pinnedDistance}%`,
      scrub: 0.6,
      animation: all,
    });

    this.nav = { st, duration, lands: at };
  }

  /** Mobile: scenes are listed one after another; each arrives, then plays its change once when seen. */
  private animateMobile(gsap: Gsap) {
    const root = this.host.nativeElement;
    const scenes = gsap.utils.toArray<HTMLElement>('[data-anim="scene"]', root);

    gsap.from(this.headingWords(), {
      autoAlpha: 0,
      y: 24,
      duration: 0.8,
      ease: 'power3.out',
      stagger: 0.07,
      scrollTrigger: { trigger: root.querySelector('[data-anim="heading"]'), start: 'top 85%', once: true },
    });

    scenes.forEach((s) => {
      this.setBefore(gsap, s);
      this.setHidden(gsap, s);

      gsap
        .timeline({ scrollTrigger: { trigger: s.querySelector('[data-anim="copy"]'), start: 'top 80%', once: true } })
        .add(this.enterCopy(gsap, s));

      gsap
        .timeline({ scrollTrigger: { trigger: s.querySelector('[data-anim="visual"]'), start: 'top 70%', once: true } })
        .add(this.enterVisual(gsap, s))
        .add(this.morph(gsap, s).duration(1.4), '+=0.2');
    });
  }
}
