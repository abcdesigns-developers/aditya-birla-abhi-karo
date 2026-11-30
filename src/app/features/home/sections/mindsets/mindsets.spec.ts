import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Mindsets } from './mindsets';

describe('Mindsets', () => {
  let fixture: ComponentFixture<Mindsets>;
  let el: HTMLElement;

  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [Mindsets] }).compileComponents();
    fixture = TestBed.createComponent(Mindsets);
    el = fixture.nativeElement;
    await fixture.whenStable();
  });

  it('shows the heading', () => {
    expect(el.querySelector('h2')?.textContent).toContain('Four mindsets');
  });

  it('lists the four mindsets with their sign text', () => {
    const items = el.querySelectorAll('[data-anim="item"]');
    expect(items.length).toBe(4);
    const text = el.textContent ?? '';
    for (const name of ['Willing but', 'Unprepared', 'Knowing, but', 'Unmotivated', 'Stop-Starters', 'Steady', 'Doers']) {
      expect(text).toContain(name);
    }
  });

  it('keeps the drawings decorative', () => {
    el.querySelectorAll('img').forEach((img) => expect(img.getAttribute('alt')).toBe(''));
  });
});

describe('Mindsets findings', () => {
  it('lists the findings for Willing but Unprepared', async () => {
    await TestBed.configureTestingModule({ imports: [Mindsets] }).compileComponents();
    const fixture = TestBed.createComponent(Mindsets);
    await fixture.whenStable();
    const detail = (fixture.nativeElement as HTMLElement).querySelector('[data-detail="willing"]')!;
    expect(detail.querySelector('h3')?.textContent).toContain('Willing but Unprepared');
    for (const n of ['35.0%', '61.9%', '23.4%', '31.5%', '40.8%', '38.1%', '8.2%', '56.3%', '87.2%', '71.1%', '49.3%', '46.7%']) {
      expect(detail.textContent).toContain(n);
    }
  });
});
