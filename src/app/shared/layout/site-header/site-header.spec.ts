import { ComponentFixture, TestBed } from '@angular/core/testing';
import { SiteHeader } from './site-header';

describe('SiteHeader', () => {
  let fixture: ComponentFixture<SiteHeader>;
  let el: HTMLElement;

  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [SiteHeader] }).compileComponents();
    fixture = TestBed.createComponent(SiteHeader);
    fixture.componentRef.setInput('links', [
      { id: 'a', label: 'First' },
      { id: 'b', label: 'Second' },
    ]);
    el = fixture.nativeElement;
    await fixture.whenStable();
  });

  it('shows the logo with a text alternative', () => {
    expect(el.querySelector('header img')?.getAttribute('alt')).toBe('Aditya Birla Capital Health Insurance');
  });

  it('has a labelled menu button that starts closed', () => {
    const button = el.querySelector('header button')!;
    expect(button.getAttribute('aria-label')).toBe('Open menu');
    expect(button.getAttribute('aria-expanded')).toBe('false');
  });

  it('lists one link per section, pointing at its id', () => {
    const links = [...el.querySelectorAll<HTMLAnchorElement>('#site-menu a')];
    expect(links.map((a) => a.getAttribute('href'))).toEqual(['#a', '#b']);
  });

  it('has a skip link to the main content', () => {
    expect(el.querySelector('a[href="#main"]')?.textContent?.trim()).toBe('Skip to main content');
  });
});
