import { AfterViewInit, Component, ElementRef, OnDestroy, ViewChild, signal } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { Satellite } from './satellite';

@Component({
  selector: 'app-contact',
  standalone: true,
  imports: [TranslatePipe],
  templateUrl: './contact.component.html',
  styleUrl: './contact.component.css',
})
export class ContactComponent implements AfterViewInit, OnDestroy {
  readonly github = 'github.com/jablo-dev';
  readonly email = 'mail@jablo.dev';
  readonly year = new Date().getFullYear();
  private readonly clock = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Europe/Berlin', hour: '2-digit', minute: '2-digit', second: '2-digit',
  });
  readonly time = signal(this.clock.format());
  @ViewChild('satellite') private canvas!: ElementRef<HTMLCanvasElement>;
  private observer?: IntersectionObserver;
  private satellite?: Satellite;
  private visible = false;
  private lastSecond = -1;

  ngAfterViewInit(): void {
    this.observer = new IntersectionObserver(([entry]) => {
      this.visible = entry.isIntersecting;
    });
    this.observer.observe(this.canvas.nativeElement);
  }

  animate(elapsed: number): void {
    const second = Math.floor(Date.now() / 1000);
    if (second !== this.lastSecond) {
      this.time.set(this.clock.format());
      this.lastSecond = second;
    }
    if (!this.visible) return;
    this.satellite ??= new Satellite(this.canvas.nativeElement);
    this.satellite.render(elapsed);
  }

  ngOnDestroy(): void {
    this.observer?.disconnect();
    this.satellite?.dispose();
  }
}
