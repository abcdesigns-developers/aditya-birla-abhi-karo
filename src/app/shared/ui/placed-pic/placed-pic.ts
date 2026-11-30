import { Component, input } from '@angular/core';
import { Illustration } from '../illustration/illustration';

/**
 * A drawing and where it sits in its box
 * (the card or frame around it). Every size and position is in % of that box.
 */
export interface Pic {
  src: string;
  /** The file's real pixel size: keeps the drawing's proportions */
  width: number;
  height: number;
  /** Shown width, % of the box's width. Leave out to follow from `h`. */
  w?: number;
  /** Shown height, % of the box's height. Leave out to follow from `w`. */
  h?: number;
  /** Gap from the box's top edge, % of the box's height (negative pokes out of the top). */
  top?: number;
  /** Gap from the box's bottom edge, % of the box's height (negative pokes out of the bottom). */
  bottom?: number;
  /** Gap from the box's left edge, % of the box's width (negative pokes out on the left). */
  left?: number;
  /** Gap from the box's right edge, % of the box's width (negative pokes out on the right). */
  right?: number;
  /*
   * Use top OR bottom, and left OR right. With neither top nor bottom the drawing is centred
   * vertically; with neither left nor right it is centred horizontally.
   * Setting both of a pair (e.g. left and right) stretches the drawing between them, so leave
   * w / h out in that case.
   */
}

/** Places a `Pic` absolutely inside its (positioned) box. */
@Component({
  selector: 'app-placed-pic',
  imports: [Illustration],
  host: {
    class: 'placed-pic',
    '[class.placed-pic--cx]': 'pic().left === undefined && pic().right === undefined',
    '[class.placed-pic--cy]': 'pic().top === undefined && pic().bottom === undefined',
    '[style.top.%]': 'pic().top',
    '[style.bottom.%]': 'pic().bottom',
    '[style.left.%]': 'pic().left',
    '[style.right.%]': 'pic().right',
    '[style.width.%]': 'pic().w',
    '[style.height.%]': 'pic().h',
    '[style.aspect-ratio]': 'pic().width + " / " + pic().height',
  },
  template: `
    <app-illustration
      class="size-full"
      [src]="pic().src"
      [width]="pic().width"
      [height]="pic().height"
      [label]="label()"
    />
  `,
  styles: `
    :host {
      /* No default top/left: each side comes from the Pic, or the centring classes below */
      position: absolute;
      translate: var(--placed-pic-x, 0) var(--placed-pic-y, 0);
    }
    :host(.placed-pic--cx) {
      left: 50%;
      --placed-pic-x: -50%;
    }
    :host(.placed-pic--cy) {
      top: 50%;
      --placed-pic-y: -50%;
    }
    /* With both w and h set, the drawing fits inside without being cropped or stretched */
    :host ::ng-deep img {
      object-fit: contain;
    }
  `,
})
export class PlacedPic {
  readonly pic = input.required<Pic>();
  /** Shown in the placeholder while the file is missing */
  readonly label = input('Illustration');
}
