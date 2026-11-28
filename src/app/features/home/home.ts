import { Component } from '@angular/core';
import { Findings } from './sections/findings/findings';
import { Hero } from './sections/hero/hero';
import { Pillars } from './sections/pillars/pillars';
import { WhatWeFound } from './sections/what-we-found/what-we-found';
import { WhyNow } from './sections/why-now/why-now';

@Component({
  selector: 'app-home',
  imports: [Hero, WhatWeFound, WhyNow, Pillars, Findings],
  templateUrl: './home.html',
})
export class Home {}