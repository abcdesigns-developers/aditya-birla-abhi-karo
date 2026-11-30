import { Component, DestroyRef, ElementRef, afterNextRender, inject, input } from '@angular/core';
import { SplitText } from 'gsap/SplitText';
import { refreshInPageOrder, useGsap } from '../../../../core/motion/gsap';
import { Illustration } from '../../../../shared/ui/illustration/illustration';
import { FOCUS_SIGN_SCALE, MINDSETS, type Spot, WIDEST, focusOn, lineup } from './mindsets.data';

type Gsap = ReturnType<typeof useGsap>['gsap'];
type ScrollTriggerStatic = ReturnType<typeof useGsap>['ScrollTrigger'];
type Timeline = ReturnType<Gsap['timeline']>;

const SHOW = { autoAlpha: 1, y: 0, duration: 0.8, ease: 'power3.out' };
const HIDE = { autoAlpha: 0, y: -16, duration: 0.5, ease: 'power2.in' };

@Component({
  selector: 'app-mindsets',
  imports: [Illustration],
  templateUrl: './mindsets.html',
  styleUrl: './mindsets.css',
})
export class Mindsets {
  readonly heading = input('Four mindsets');

  protected readonly mindsets = MINDSETS;
  protected readonly widest = WIDEST;

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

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

      // The heading is split into words, so wait for the web font before measuring it
      const fontsReady = document.fonts?.ready ?? Promise.resolve();
      fontsReady.then(() => {
        if (destroyed) return;

        // With reduced motion nothing matches: everything is simply listed
        mm.add(
          {
            desktop: '(min-width: 1024px) and (prefers-reduced-motion: no-preference)',
            mobile: '(max-width: 1023.98px) and (prefers-reduced-motion: no-preference)',
          },
          (ctx) => {
            const { desktop } = ctx.conditions as { desktop: boolean };
            this.arrive(gsap);
            if (desktop) this.animateDesktop(gsap, ScrollTrigger);
            else this.animateMobile(gsap);
            return () => this.stage().classList.remove('is-stacked');
          },
          this.host.nativeElement,
        );
        refreshInPageOrder();
      });
    });
  }

  private stage() {
    return this.host.nativeElement.querySelector<HTMLElement>('[data-anim="stage"]')!;
  }

  /** Heading word by word; the ground line draws; the people step up one by one and their signs fill in */
  private arrive(gsap: Gsap) {
    const root = this.host.nativeElement;
    const q = gsap.utils.selector(root);
    const words = SplitText.create(q('[data-anim="heading"]'), { type: 'words' }).words;

    gsap.from(words, {
      autoAlpha: 0,
      y: 30,
      duration: 0.8,
      ease: 'power3.out',
      stagger: 0.07,
      scrollTrigger: { trigger: root, start: 'top 80%', once: true },
    });

    gsap
      .timeline({ scrollTrigger: { trigger: q('[data-anim="row"]')[0], start: 'top 75%', once: true } })
      .from(q('[data-anim="ground"]'), { scaleX: 0, duration: 1, ease: 'power2.inOut' }, 0)
      .from(q('[data-anim="person"]'), { autoAlpha: 0, y: 60, duration: 0.9, ease: 'power3.out', stagger: 0.15 }, 0.2)
      .from(q('[data-anim="words"]'), { autoAlpha: 0, scale: 0.85, duration: 0.6, ease: 'back.out(1.8)', stagger: 0.15 }, 0.7);
  }

  /**
   * Desktop: the section sticks while the story plays on one stage.
   * For each mindset with findings: it steps forward and grows, the others step back;
   * then its findings show one panel at a time.
   */
  private animateDesktop(gsap: Gsap, ScrollTrigger: ScrollTriggerStatic) {
    const root = this.host.nativeElement;
    const stage = this.stage();
    const people = gsap.utils.toArray<HTMLElement>('[data-anim="item"]', root);

    stage.classList.add('is-stacked');
    this.place(gsap, people, lineup(MINDSETS));
    gsap.set(root.querySelectorAll('[data-panel]'), { autoAlpha: 0, y: 24 });
    gsap.set(root.querySelectorAll('[data-anim="link"]'), { scaleX: 0 });
    this.setBarsEmpty(gsap, root);

    const tl = gsap.timeline({ defaults: { duration: 1, ease: 'power2.inOut' } });
    let steps = 0;
    const featured = MINDSETS.map((m, i) => ({ m, i })).filter(({ m }) => m.detail);

    featured.forEach(({ m, i }, n) => {
      const detail = root.querySelector<HTMLElement>(`[data-detail="${m.id}"]`)!;
      const panel = (name: string) => detail.querySelector<HTMLElement>(`[data-panel="${name}"]`)!;
      const links = (el: HTMLElement) => el.querySelectorAll('[data-anim="link"]');

      // 1. It steps forward, the others step back
      this.move(tl, people, focusOn(MINDSETS, i, 'near'), '+=0.3');
      // Its sign's words grow with it, as in the report
      tl.to(people[i], { '--sign-scale': FOCUS_SIGN_SCALE, duration: 1.2 }, '<');
      // 2. The others step further back; its share and gap come in
      this.move(tl, people, focusOn(MINDSETS, i, 'far'), '+=0.4');
      tl.to(links(panel('overview')), { scaleX: 1, duration: 0.6 }, '<0.4').to(panel('overview'), SHOW, '<0.2');
      // 3. Who they are (the share moves into the red box, with their quote)
      tl.to(panel('overview'), HIDE, '+=0.6')
        .to(panel('head'), SHOW, '>-0.1')
        .to(links(panel('head')), { scaleX: 1, duration: 0.5 }, '<')
        .to(panel('who'), SHOW, '<0.15');
      this.fillBars(tl, panel('who'));
      // 4. What they do
      tl.to(panel('who'), HIDE, '+=0.8').to(panel('action'), SHOW, '>-0.1');
      this.fillBars(tl, panel('action'));
      // 5. What gets in their way
      tl.to(panel('action'), HIDE, '+=0.8').to(panel('frictions'), { ...SHOW, stagger: 0.1 }, '>-0.1');
      steps += 6;

      // Before the next mindset with findings: clear the stage
      if (n < featured.length - 1) {
        tl.to([panel('frictions'), panel('head')], HIDE, '+=0.8').to(people[i], { '--sign-scale': 1 }, '<');
        steps += 1;
      }
    });

    // Short hold at the end before the section scrolls away
    tl.to({}, { duration: 0.8 });

    ScrollTrigger.create({
      trigger: root.querySelector('section'),
      start: 'top top',
      end: `+=${steps * 70}%`,
      pin: true,
      anticipatePin: 1,
      scrub: 0.6,
      animation: tl,
    });
  }

  /** Phones (and tablets): everything is listed; each panel rises in when seen and its bars fill */
  private animateMobile(gsap: Gsap) {
    const root = this.host.nativeElement;
    gsap.utils.toArray<HTMLElement>('[data-panel]', root).forEach((panel) => {
      this.setBarsEmpty(gsap, panel);
      const tl = gsap
        .timeline({ scrollTrigger: { trigger: panel, start: 'top 85%', once: true } })
        .from(panel, { autoAlpha: 0, y: 32, duration: 0.8, ease: 'power3.out' });
      this.fillBars(tl, panel);
    });
  }

  private place(gsap: Gsap, people: HTMLElement[], spots: Spot[]) {
    people.forEach((el, i) => gsap.set(el, { left: `${spots[i].left}%`, width: `${spots[i].width}%`, bottom: `${spots[i].bottom}%`, '--sign-scale': 1 }));
  }

  private move(tl: Timeline, people: HTMLElement[], spots: Spot[], at: string) {
    people.forEach((el, i) =>
      tl.to(el, { left: `${spots[i].left}%`, width: `${spots[i].width}%`, bottom: `${spots[i].bottom}%`, duration: 1.2 }, i === 0 ? at : '<'),
    );
  }

  /** Sliders back to the start, bars empty: they fill when their panel shows */
  private setBarsEmpty(gsap: Gsap, scope: Element) {
    scope.querySelectorAll<HTMLElement>('[data-to]').forEach((el) => gsap.set(el, { left: '0%' }));
    // A white cover over each bar: it slides away to show the bar
    scope.querySelectorAll<HTMLElement>('[data-wipe]').forEach((el) => gsap.set(el, { scaleX: 1 }));
  }

  private fillBars(tl: Timeline, panel: HTMLElement) {
    panel.querySelectorAll<HTMLElement>('[data-to]').forEach((el) => {
      tl.to(el, { left: `${el.dataset['to']}%`, duration: 0.9, ease: 'power3.out' }, '<0.1');
    });
    panel.querySelectorAll<HTMLElement>('[data-wipe]').forEach((el) => {
      tl.to(el, { scaleX: 0, duration: 0.9, ease: 'power3.out' }, '<0.1');
    });
  }
}
