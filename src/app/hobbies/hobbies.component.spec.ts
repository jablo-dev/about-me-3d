import { TestBed } from '@angular/core/testing';
import { provideTranslateService, TranslateService } from '@ngx-translate/core';
import en from '../../../public/i18n/en.json';
import de from '../../../public/i18n/de.json';
import { HobbiesComponent } from './hobbies.component';

describe('Personal log', () => {
  it('shows only the selected language’s book titles and displays all five lists in both languages', () => {
    TestBed.configureTestingModule({ providers: [provideTranslateService()] });
    const translations = TestBed.inject(TranslateService);
    translations.setTranslation('en', en);
    translations.setTranslation('de', de);
    const fixture = TestBed.createComponent(HobbiesComponent);
    const root: HTMLElement = fixture.nativeElement;

    for (const [language, copy] of [['en', en.hobbies], ['de', de.hobbies]] as const) {
      translations.use(language);
      fixture.detectChanges();
      expect(root.querySelector('h2')?.textContent).toBe(copy.title);
      const lists = root.querySelectorAll('ul');
      expect(Array.from(lists, list => list.children.length)).toEqual([5, 7, 3, 2, 1]);
      expect(Array.from(lists[0].children, row => row.textContent?.trim())).toEqual(copy.reading);
      expect(root.textContent).not.toContain('World of Warcraft');
      expect(root.querySelectorAll('article .badge')).toHaveLength(5);
      for (const item of [...copy.watching, ...copy.universes, ...copy.sports, ...copy.trips]) {
        expect(root.textContent).toContain(item);
      }
    }
  });
});
