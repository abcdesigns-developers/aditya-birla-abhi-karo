import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Pillars } from './pillars';

describe('Pillars', () => {
  let fixture: ComponentFixture<Pillars>;
  let el: HTMLElement;

  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [Pillars] }).compileComponents();
    fixture = TestBed.createComponent(Pillars);
    el = fixture.nativeElement;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(fixture.componentInstance).toBeTruthy();
  });

  it('shows a tab for each of the four areas, with the first one active', () => {
    const tabs = [...el.querySelectorAll<HTMLButtonElement>('nav button')];
    expect(tabs.map((t) => t.textContent?.replace('(coming soon)', '').trim())).toEqual([
      'Diet',
      'Sleep',
      'Movement',
      'Managing Stress',
    ]);
    expect(tabs[0].getAttribute('aria-current')).toBe('true');
  });

  it('makes every tab clickable', () => {
    el.querySelectorAll<HTMLButtonElement>('nav button').forEach((tab) => expect(tab.disabled).toBe(false));
  });

  it('points each enabled tab at a slide that exists', () => {
    el.querySelectorAll<HTMLButtonElement>('nav button').forEach((tab) => {
      const id = tab.getAttribute('aria-controls');
      expect(id && el.querySelector(`#${id}`)).toBeTruthy();
    });
  });

  it('shows the real numbers by default (no motion)', () => {
    expect(el.textContent).toContain('47.2%');
    for (const n of ['48.6%', '8.5%', '1,093', '41.8%']) expect(el.textContent).toContain(n);
  });

  it('uses real tables for the chart and the gender split', () => {
    expect(el.querySelectorAll('table').length).toBe(2);
    expect(el.querySelectorAll('th[scope="row"]').length).toBe(7 + 2);
  });
});
