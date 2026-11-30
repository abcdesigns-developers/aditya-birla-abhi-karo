import { Component } from '@angular/core';
import { MenuLink, SiteHeader } from '../../shared/layout/site-header/site-header';
import { Hero } from './sections/hero/hero';
import { KeyFindings } from './sections/key-findings/key-findings';
import { Mindsets } from './sections/mindsets/mindsets';
import { Pillars } from './sections/pillars/pillars';
import { WhatWeFound } from './sections/what-we-found/what-we-found';
import { WhyNow } from './sections/why-now/why-now';

@Component({
  selector: 'app-home',
  imports: [SiteHeader, Hero, WhatWeFound, WhyNow, Pillars, Mindsets, KeyFindings],
  templateUrl: './home.html',
})
export class Home {
  /** Menu entries: the ids match the sections in home.html */
  protected readonly menu: MenuLink[] = [
    { id: 'intent-action-gap', label: 'The intent-action gap' },
    { id: 'why-now', label: 'Why this report now?' },
    { id: 'four-areas', label: 'Inside the four areas' },
    { id: 'mindsets', label: 'Four mindsets' },
    { id: 'what-we-found', label: 'What we found' },
  ];
}
