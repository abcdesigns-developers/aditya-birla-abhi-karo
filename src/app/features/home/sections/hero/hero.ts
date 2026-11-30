import { Component, DestroyRef, ElementRef, afterNextRender, inject, input } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { useGsap } from '../../../../core/motion/gsap';

/** Timing, in seconds */
const CLIMB = 0.45; // for an element to climb up out of the box
const FLY = 0.9; // for it to arc over to where it lands

/** The four areas that pop out of the box */
type ItemIcon = 'diet' | 'sleep' | 'movement' | 'stress';
interface Item {
  label: string;
  icon: ItemIcon;
  colour: string;
  /** Where it lands, in cube edges from the left of the stage */
  x: number;
}

/** Which element each HEALTH cube (H, E, L, T, H) grows out of */
const SOURCE = [0, 1, 2, 2, 3];

interface Point {
  x: number;
  y: number;
}
interface Home extends Point {
  w: number;
  h: number;
}

@Component({
  selector: 'app-hero',
  imports: [NgTemplateOutlet],
  templateUrl: './hero.html',
  styleUrl: './hero.css',
})
export class Hero {
  readonly title = input('India Health Gap Index');
  readonly tag = input('A Consumer Health Insights Report');
  readonly date = input('November 2026');
  readonly dateTime = input('2026-11');
  /** The full report. Put the file in /public at this path. */
  readonly pdfUrl = input('/downloads/abhikaro-india-health-gap-index-2026.pdf');

  protected readonly left = ['H', 'E'];
  protected readonly right = ['L', 'T', 'H'];

  /** Landing spots line up with the slots: H 0.75, E 2.25, (A 3.75), L 5.25, T 6.75, H 8.25 */
  protected readonly items: Item[] = [
    { label: 'Diet', icon: 'diet', colour: 'var(--color-green)', x: 0.75 },
    { label: 'Sleep', icon: 'sleep', colour: 'var(--color-purple)', x: 2.25 },
    { label: 'Movement', icon: 'movement', colour: 'var(--color-orange)', x: 6 },
    { label: 'Managing stress', icon: 'stress', colour: 'var(--color-red)', x: 8.25 },
  ];

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

  constructor() {
    const destroyRef = inject(DestroyRef);

    afterNextRender(() => {
      const root = this.host.nativeElement;

      // Keep the ivory ground's corner just past the A's column, at the cube row, whatever the layout
      const section = root.querySelector<HTMLElement>('section')!;
      const placeGround = () => this.placeGround(root, section);
      placeGround();
      const resize = new ResizeObserver(placeGround);
      resize.observe(section);
      // The next section's white corner, which the ground's diagonal lines up with
      const corner = document.querySelector('[data-ground-corner]');
      if (corner) resize.observe(corner);
      document.fonts?.ready.then(placeGround);

      const { gsap } = useGsap();
      const mm = gsap.matchMedia();

      // People who asked for less motion see the finished layout straight away
      mm.add('(prefers-reduced-motion: no-preference)', () => this.play(gsap, root), root);

      destroyRef.onDestroy(() => {
        mm.revert();
        resize.disconnect();
      });
    });
  }

  /**
   * The sequence:
   *  1. Only a closed box, in the empty slot of the row. It drops in and its lid flaps open.
   *  2. Diet, sleep, movement and managing stress pop out of it one by one and land along the row.
   *  3. Each one turns into letter cubes and the box gets its A: HEALTH.
   *  4. The A box rises out of the row, and the report's name and sub-heading pop up.
   */
  private play(gsap: ReturnType<typeof useGsap>['gsap'], root: HTMLElement) {
    const q = gsap.utils.selector(root);
    const stage = q('[data-anim="stage"]')[0];
    const aSlot = q('[data-anim="a"]')[0];
    const aCube = q('[data-anim="a-cube"]')[0];
    const aLetter = q('[data-anim="a-letter"]')[0];
    const cubes = q('[data-anim="group"] .hero__slot'); // H, E, L, T, H
    const items = q('[data-anim="item"]');

    // One cube edge in pixels right now (the whole scene is measured in cubes)
    const s = aCube.offsetWidth;

    // ---- Measure everything in its final place, before anything is moved ----
    const st = stage.getBoundingClientRect();
    const measure = (el: Element): Home => {
      const r = el.getBoundingClientRect();
      return { x: r.left - st.left + r.width / 2, y: r.top - st.top + r.height / 2, w: r.width, h: r.height };
    };
    const box = measure(aSlot);
    const cubeHomes = cubes.map(measure);
    const itemHomes = items.map(measure);
    // While things come out of it, the box sits level with the row
    const drop = cubeHomes[0].y - box.y;
    box.y += drop;

    // ---- Starting state: a closed box with no letter, in the row's empty slot; nothing else ----
    gsap.set(aSlot, { y: drop });
    gsap.set(aCube, { '--flap': '0deg' });
    gsap.set(aLetter, { autoAlpha: 0, scale: 0 });
    gsap.set(cubes, { autoAlpha: 0 });
    items.forEach((item, i) =>
      // Deep inside the box: centred on it, a little low, and small (far away from us)
      gsap.set(item, { x: box.x - itemHomes[i].x, y: box.y - itemHomes[i].y + 0.15 * s, scale: 0.3 }),
    );
    // The report's name waits for the end. Only faded (never hidden), so screen readers still read it.
    gsap.set(q('[data-anim="hero-text"]'), { opacity: 0, y: 36, scale: 0.92 });
    gsap.set(q('[data-anim="footer"]'), { opacity: 0, y: 20 });

    const tl = gsap.timeline({ delay: 0.3 });

    // 1. The box drops in with a bounce, then its flaps swing open
    const lid = q('[data-anim="a-lid"]');
    tl.from(aSlot, { autoAlpha: 0, y: '-=' + 0.6 * s, duration: 0.6, ease: 'bounce.out' }, 0)
      .set(lid, { autoAlpha: 0 }, 0.7)
      .to(aCube, { '--flap': '125deg', duration: 0.75, ease: 'back.out(1.5)' }, 0.7);

    // The box's walls, measured once it has stopped moving (it doesn't move again until step 4)
    let walls: Point[] = [];
    tl.call(() => (walls = this.wallOutline(root, st)), [], 0.9);

    // 2. The four elements pop out one at a time and arc over to where they land
    let lastLanding = 0;
    items.forEach((item, i) => {
      const home = itemHomes[i];
      const side = home.x < box.x ? -1 : 1;
      const at = 1.1 + i * 0.28;
      // While inside, the element is drawn in front of the box but with the walls cut out of it,
      // so it only shows through the opening.
      const clip = () => this.clipBehind(gsap, item, home, walls);

      tl.set(item, { autoAlpha: 1 }, at)
        .to(
          item,
          {
            x: box.x - home.x + side * 0.15 * s,
            y: box.y - home.y - 1.15 * s,
            scale: 0.55,
            rotation: side * 8,
            duration: CLIMB,
            ease: 'power2.out',
            onStart: clip,
            onUpdate: clip,
          },
          at,
        )
        .set(item, { clipPath: 'none' }, at + CLIMB)
        // Sideways at an even pace; up to a peak, then down with a bounce: a throw
        .to(item, { x: 0, rotation: 0, scale: 1, duration: FLY, ease: 'power1.inOut' }, at + CLIMB)
        .to(item, { y: -1.1 * s, duration: FLY * 0.4, ease: 'power2.out' }, at + CLIMB)
        .to(item, { y: 0, duration: FLY * 0.6, ease: 'bounce.out' }, at + CLIMB + FLY * 0.4);
      lastLanding = at + CLIMB + FLY;
    });

    // 3. Flaps close; each element flips away and the letter cubes of HEALTH grow out of it
    const change = lastLanding + 0.35;
    tl.to(aCube, { '--flap': '0deg', duration: 0.5, ease: 'power2.inOut' }, lastLanding - 0.5)
      .set(lid, { autoAlpha: 1 }, lastLanding)
      .to(
      items,
      { rotationY: 90, scale: 0.6, autoAlpha: 0, duration: 0.35, ease: 'power2.in', stagger: 0.08 },
      change,
    );

    cubes.forEach((cube, i) => {
      const from = itemHomes[SOURCE[i]];
      const home = cubeHomes[i];
      const at = change + 0.25 + SOURCE[i] * 0.08 + (i === 3 ? 0.08 : 0);
      tl.fromTo(
        cube,
        { autoAlpha: 0, x: from.x - home.x, y: from.y - home.y, scale: 0.3 },
        { autoAlpha: 1, x: 0, y: 0, scale: 1, duration: 0.6, ease: 'back.out(1.8)' },
        at,
      );
    });
    tl.to(aLetter, { autoAlpha: 1, scale: 1, duration: 0.5, ease: 'back.out(2)' }, change + 0.3);

    // 4. The A box rises out of the row; then the report's name and the footer pop up
    const rise = change + 1.3;
    tl.to(aSlot, { y: 0, duration: 0.9, ease: 'back.out(1.3)' }, rise)
      .to(
        q('[data-anim="hero-text"]'),
        { opacity: 1, y: 0, scale: 1, duration: 0.8, ease: 'back.out(1.6)', stagger: 0.15 },
        rise + 0.5,
      )
      .to(q('[data-anim="footer"]'), { opacity: 1, y: 0, duration: 0.7, ease: 'power3.out', stagger: 0.1 }, rise + 1.1);
  }

  /**
   * Shape the ivory ground from the real layout (all in section pixels):
   *  - The gentle slope runs through the cube row: the right edge of the A's column (3 slots of
   *    1.5 cubes in from the stage's left), a little below the row's top. The stage's own box never
   *    moves (only the cubes inside it are animated), so it is safe to measure at any time.
   *  - Large screens: the next section cuts a white triangle into its top-right corner. The diagonal
   *    is that triangle's edge carried straight up, so the two sections read as one line. It starts
   *    where it crosses the gentle slope.
   *  - Phones (no triangle): a diagonal from the A's column off the right edge; the bottom stays ivory.
   */
  private placeGround(root: HTMLElement, section: HTMLElement) {
    const stage = root.querySelector<HTMLElement>('[data-anim="stage"]')!;
    const ground = root.querySelector<HTMLElement>('[data-anim="ground"]')!;
    const s = root.querySelector<HTMLElement>('[data-anim="a-cube"]')!.offsetWidth;
    const sec = section.getBoundingClientRect();
    const st = stage.getBoundingClientRect();
    const SLOPE = 0.09; // the gentle slope on the left

    const ax = st.left - sec.left + s * 4.5;
    const ay = st.top - sec.top + s * (1.63 + 0.45); // row top (--rise) + a little

    let turn: Point = { x: ax, y: ay };
    let end: Point = { x: sec.width, y: ay + (sec.width - ax) * 0.41 };

    // Only the triangle's size is read, never its position: the next section is pinned while it
    // scrolls, but it always starts right below this one, with the triangle in its top-right corner.
    const corner = document.querySelector<HTMLElement>('[data-ground-corner]');
    const cw = corner?.offsetWidth ?? 0;
    const ch = corner?.offsetHeight ?? 0;
    if (cw > 0 && ch > 0) {
      // The triangle's top-left corner, and how steeply its edge falls
      end = { x: sec.width - cw, y: sec.height };
      const m = ch / cw;
      // Where that line, carried up and left, crosses the gentle slope through the row
      const x = Math.min(end.x, (end.y - m * end.x - ay + SLOPE * ax) / (SLOPE - m));
      turn = { x, y: ay + SLOPE * (x - ax) };
    }

    const px = (n: number) => `${n.toFixed(1)}px`;
    ground.style.setProperty('--kx', px(turn.x));
    ground.style.setProperty('--ky', px(turn.y));
    ground.style.setProperty('--ex', px(end.x));
    ground.style.setProperty('--ey', px(end.y));
  }

  /** The outline of the A box's two visible walls (left + right), in stage pixels. */
  private wallOutline(root: HTMLElement, st: DOMRect): Point[] {
    return ['fl-t', 'fr-t', 'br-t', 'br-b', 'fr-b', 'fl-b'].map((name) => {
      const r = root.querySelector(`[data-corner="${name}"]`)!.getBoundingClientRect();
      return { x: r.left - st.left, y: r.top - st.top };
    });
  }

  /**
   * Cut the box's walls out of an element, so whatever part of it is still "inside" the box is hidden.
   * clip-path works in the element's own (moved, scaled, tilted) coordinates, so on every frame each wall
   * corner is converted from stage pixels into the element's local space.
   */
  private clipBehind(gsap: ReturnType<typeof useGsap>['gsap'], el: HTMLElement, home: Home, walls: Point[]) {
    if (!walls.length) return;
    const x = gsap.getProperty(el, 'x') as number;
    const y = gsap.getProperty(el, 'y') as number;
    const scale = gsap.getProperty(el, 'scale') as number;
    const turn = (-(gsap.getProperty(el, 'rotation') as number) * Math.PI) / 180;
    const cos = Math.cos(turn);
    const sin = Math.sin(turn);

    const local = (p: Point) => {
      // Relative to the element's current centre, then undo its tilt and scale
      const dx = p.x - (home.x + x);
      const dy = p.y - (home.y + y);
      const lx = (dx * cos - dy * sin) / scale + home.w / 2;
      const ly = (dx * sin + dy * cos) / scale + home.h / 2;
      return `${lx.toFixed(1)} ${ly.toFixed(1)}`;
    };

    // A huge rectangle with the walls as a hole in it (even-odd fill)
    const hole = walls.map(local).join(' L ');
    el.style.clipPath = `path(evenodd, "M -9999 -9999 H 9999 V 9999 H -9999 Z M ${hole} Z")`;
  }
}
