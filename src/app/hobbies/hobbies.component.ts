import { Component } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';

@Component({
  selector: 'app-hobbies',
  imports: [TranslatePipe],
  templateUrl: './hobbies.component.html',
  styleUrl: './hobbies.component.css',
})
export class HobbiesComponent {
  readonly categories = [
    { title: 'books', list: 'reading', icon: 'M3 15v-3a9 9 0 0 1 18 0v3M3 14h4v7H5a2 2 0 0 1-2-2zm18 0h-4v7h2a2 2 0 0 0 2-2z' },
    { title: 'shows', list: 'watching', icon: 'M2 5h20v14H2z M10 9l5 3-5 3z' },
    { title: 'worlds', list: 'universes', icon: 'M20 12a8 8 0 1 1-16 0 8 8 0 1 1 16 0 M2 18a12 3-31 1 1 20-12 12 3-31 1 1-20 12' },
    { title: 'activity', list: 'sports', icon: 'M2 13h5l3-9 4 16 3-7h5' },
    { title: 'travel', list: 'trips', icon: 'M3 11l3-6h12l3 6v7H3z M3 11h18 M6 14h2 M16 14h2 M5 18v2 M19 18v2' },
  ];
}
