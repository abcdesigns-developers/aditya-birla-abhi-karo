import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Hero } from './hero';

describe('Hero', () => {
  let fixture: ComponentFixture<Hero>;
  let el: HTMLElement;

  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [Hero] }).compileComponents();
    fixture = TestBed.createComponent(Hero);
    el = fixture.nativeElement;
    await fixture.whenStable();
  });

  it('uses the report title as the page h1', () => {
    expect(el.querySelector('h1')?.textContent?.trim()).toBe('India Health Gap Index');
  });

  it('shows the report sub-heading', () => {
    expect(el.textContent).toContain('A Consumer Health Insights Report');
  });

  it('spells HEALTH across six cubes, with A on its own', () => {
    const letters = [...el.querySelectorAll('.cube__front')].map((f) => f.textContent?.trim());
    expect(letters).toEqual(['H', 'E', 'L', 'T', 'H', 'A']);
  });

  it('has diet, sleep, movement and managing stress ready to pop out of the box', () => {
    const labels = [...el.querySelectorAll('.hero__item-label')].map((l) => l.textContent?.trim());
    expect(labels).toEqual(['Diet', 'Sleep', 'Movement', 'Managing stress']);
  });

  it('gives the cube scene one label for screen readers', () => {
    expect(el.querySelector('[role="img"]')?.getAttribute('aria-label')).toContain('HEALTH');
  });

  it('offers the report as a PDF download', () => {
    const link = el.querySelector('a[download]');
    expect(link?.textContent?.trim()).toBe('Download PDF');
    expect(link?.getAttribute('href')).toMatch(/\.pdf$/);
  });

  it('marks up the date', () => {
    expect(el.querySelector('time')?.getAttribute('datetime')).toBe('2026-11');
  });
});
