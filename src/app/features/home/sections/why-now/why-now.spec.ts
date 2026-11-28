import { ComponentFixture, TestBed } from '@angular/core/testing';
import { WhyNow } from './why-now';

describe('WhyNow', () => {
  let fixture: ComponentFixture<WhyNow>;
  let el: HTMLElement;

  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [WhyNow] }).compileComponents();
    fixture = TestBed.createComponent(WhyNow);
    el = fixture.nativeElement;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(fixture.componentInstance).toBeTruthy();
  });

  it('uses an h2 for the section heading', () => {
    expect(el.querySelector('h2')?.textContent?.trim()).toBe('Why this report now?');
  });

  it('has one h3 per scene', () => {
    expect(el.querySelectorAll('h3').length).toBe(4);
  });

  it('keeps every number in the readable text, not only in the pictures', () => {
    const text = [...el.querySelectorAll('[data-anim="copy"]')].map((c) => c.textContent).join(' ');
    for (const n of ['24.0%', '30.7%', '22.9%', '27.3%', '14.1%', '47.4%', '19.1%', '44.3%', '87.6%']) {
      expect(text).toContain(n);
    }
  });

  it('has a named, clickable line for each scene, with the first one current', () => {
    const lines = [...el.querySelectorAll<HTMLButtonElement>('nav button')];
    expect(lines.map((b) => b.textContent?.replace(/\s+/g, ' ').trim())).toEqual([
      'Scene 01: Lifestyle diseases',
      'Scene 02: Access to care',
      'Scene 03: Work and screens',
      'Scene 04: The mind',
    ]);
    expect(lines[0].getAttribute('aria-current')).toBe('step');
  });

  it('hides the pictures from screen readers', () => {
    const visuals = el.querySelectorAll('[data-anim="visual"]');
    expect(visuals.length).toBe(4);
    visuals.forEach((v) => expect(v.getAttribute('aria-hidden')).toBe('true'));
  });
});
