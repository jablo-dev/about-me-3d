import { Component, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { TranslatePipe } from '@ngx-translate/core';
import { TechNavigationService } from '../services/tech-navigation.service';
import { PROJECT_CARDS } from '../config/project-cards.config';

@Component({
  selector: 'app-projects',
  imports: [TranslatePipe],
  templateUrl: './projects.component.html',
  styleUrl: './projects.component.css',
})
export class ProjectsComponent {
  readonly projects = PROJECT_CARDS;
  readonly selected = signal(this.projects[0]);

  constructor() {
    inject(TechNavigationService).techSelected.pipe(takeUntilDestroyed()).subscribe(tech => {
      const normalize = (value: string) => value.toLowerCase().replace(/[-_]/g, ' ');
      const query = normalize(tech);
      const exact = this.projects.find(card => card.techstack.some(value => normalize(value) === query));
      const project = exact ?? this.projects.find(card => card.techstack.some(value => {
        const name = normalize(value);
        return name === query || name.split(' ')[0] === query || query.split(' ')[0] === name;
      }));
      if (project) this.selected.set(project);
    });
  }
}
