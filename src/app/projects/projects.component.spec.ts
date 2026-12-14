import { TestBed } from '@angular/core/testing';
import { provideTranslateService, TranslateService } from '@ngx-translate/core';
import en from '../../../public/i18n/en.json';
import de from '../../../public/i18n/de.json';
import { TechNavigationService } from '../services/tech-navigation.service';
import { ProjectsComponent } from './projects.component';

describe('Mission logs', () => {
  it('shows localized achievements and keeps both project selectors in sync', () => {
    TestBed.configureTestingModule({ providers: [provideTranslateService()] });
    const translations = TestBed.inject(TranslateService);
    translations.setTranslation('en', en);
    translations.setTranslation('de', de);
    translations.use('en');
    const fixture = TestBed.createComponent(ProjectsComponent);
    const root: HTMLElement = fixture.nativeElement;
    fixture.detectChanges();
    const picker = root.querySelector('select')!;
    const buttons = root.querySelectorAll('button');
    expect(buttons.length).toBe(9);
    for (const language of ['en', 'de'] as const) {
      const copy = { en, de }[language].projects;
      translations.use(language);
      fixture.detectChanges();
      buttons.forEach((button, index) => {
        button.click();
        fixture.detectChanges();
        expect(picker.selectedIndex).toBe(index);
        const card = fixture.componentInstance.projects[index];
        const log = copy[card.id as 'saas' | 'wintools' | 'legacyweb' | 'ggdb' | 'gamedev' | 'agile' | 'aidev' | 'aboutme' | 'systems'];
        const ongoing = ['saas', 'legacyweb', 'ggdb', 'gamedev', 'agile', 'aidev'].includes(card.id);
        expect(button.querySelector('.tooltip')?.textContent).toBe(ongoing ? copy.active : undefined);
        expect(picker.selectedOptions[0].textContent).toBe(log.title + (ongoing ? ' · ' + copy.active : ''));
        expect(root.querySelector('h3')?.textContent).toBe(log.title);
        expect(Array.from(root.querySelectorAll('h4'), el => el.textContent))
          .toEqual(log.achievements.map(a => a.skill));
        expect(Array.from(root.querySelectorAll('li'), el => el.textContent))
          .toEqual(log.achievements.flatMap(a => a.points));
        expect(root.textContent).not.toContain('projects.');
      });
    }
    for (const tech of ['PC', 'LAN', 'Windows', 'RAID', 'VMs', 'Linux', 'CachyOS', 'macOS']) {
      TestBed.inject(TechNavigationService).navigateToTech(tech);
      fixture.detectChanges();
      expect(root.querySelector('h3')?.textContent).toBe(de.projects.systems.title);
    }
    TestBed.inject(TechNavigationService).navigateToTech('Uniface');
    fixture.detectChanges();
    expect(root.querySelector('h3')?.textContent).toBe(de.projects.wintools.title);
    translations.use('en');
    fixture.detectChanges();
    expect(root.querySelector('h3')?.textContent).toBe(en.projects.wintools.title);
    picker.selectedIndex = 0;
    picker.dispatchEvent(new Event('change'));
    fixture.detectChanges();
    expect(root.querySelector('h3')?.textContent).toBe(en.projects.saas.title);
  });
});
