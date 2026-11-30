import { ComponentFixture, TestBed } from '@angular/core/testing';
import { KeyFindings } from './key-findings';

describe('KeyFindings', () => {
  let fixture: ComponentFixture<KeyFindings>;
  let el: HTMLElement;

  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [KeyFindings] }).compileComponents();
    fixture = TestBed.createComponent(KeyFindings);
    el = fixture.nativeElement;
    await fixture.whenStable();
  });

  it('shows the heading and five cards', () => {
    expect(el.querySelector('h2')?.textContent).toContain('What we found');
    expect(el.querySelectorAll('[data-anim="card"]').length).toBe(5);
  });

  it('keeps every finding readable, with bold from the ** markers', () => {
    const text = el.textContent ?? '';
    for (const n of ['13.3%', '34.3%', '8 in 10', '61.6%', '9% smaller']) expect(text).toContain(n);
    expect(el.querySelector('strong')?.textContent).toBe('13.3%');
  });

  it('opens a card when it is clicked', async () => {
    const button = el.querySelectorAll<HTMLButtonElement>('.kf__hit')[2];
    expect(button.getAttribute('aria-pressed')).toBe('false');
    button.click();
    await fixture.whenStable();
    expect(button.getAttribute('aria-pressed')).toBe('true');
  });
});

describe('KeyFindings pictures', () => {
  it('points every card at its picture in /images/founds', async () => {
    await TestBed.configureTestingModule({ imports: [KeyFindings] }).compileComponents();
    const fixture = TestBed.createComponent(KeyFindings);
    await fixture.whenStable();
    const srcs = [...(fixture.nativeElement as HTMLElement).querySelectorAll('img')].map((img) => img.getAttribute('src'));
    expect(srcs).toEqual([
      '/images/founds/10.png',
      '/images/founds/11.png',
      '/images/founds/7.png',
      '/images/founds/8.png',
      '/images/founds/9.png',
    ]);
  });
});
