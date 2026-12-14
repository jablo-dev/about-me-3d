import {
  Component,
  ElementRef,
  OnDestroy,
  ViewChild,
  AfterViewInit,
  afterNextRender,
  inject,
  Injector,
  NgZone,
  ChangeDetectorRef,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { TranslateService, TranslatePipe } from '@ngx-translate/core';
import { BackgroundSceneService } from '../services/background-scene.service';
import { SpaceSceneService } from '../services/space-scene.service';
import { TechNavigationService } from '../services/tech-navigation.service';
import { PlanetService } from '../services/planet.service';
import { MoonService } from '../services/moon.service';
import { ProjectsComponent } from '../projects/projects.component';
import { PROJECT_CARDS } from '../config/project-cards.config';
import { ContactComponent } from '../contact/contact.component';
import { HobbiesComponent } from '../hobbies/hobbies.component';

@Component({
  selector: 'app-landing',
  standalone: true,
  imports: [CommonModule, TranslatePipe, ProjectsComponent, HobbiesComponent, ContactComponent],
  templateUrl: './landing.component.html',
  styleUrl: './landing.component.css',
})
export class LandingComponent implements AfterViewInit, OnDestroy {
  @ViewChild('canvas') private canvasRef!: ElementRef<HTMLCanvasElement>;
  @ViewChild('sceneCanvas') private sceneCanvasRef!: ElementRef<HTMLCanvasElement>;
  private readonly injector = inject(Injector);
  @ViewChild('controls') private controls!: ElementRef<HTMLElement>;
  @ViewChild(ContactComponent) private contact?: ContactComponent;

  private animationId!: number;
  private clock = Date.now();
  private lastMoonUpdate = 0;

  hardware = false;
  readonly softwareSkills = ['Angular', '.NET', 'SpringBoot', 'TypeScript', 'JavaScript', 'HTML',
    'CSS', 'Java', 'C#', 'MySQL', 'PHP', 'Git', 'Jest', 'Teamwork', 'Scrum', 'Unity 6',
    'Unreal 5', 'Godot 4', 'WebGL', 'ThreeJS', 'REST API'];
  readonly hardwareSkills = PROJECT_CARDS.find(card => card.id === 'systems')!.techstack;

  currentDate = '';
  currentLang = 'en';
  moonX = 0;
  moonY = 0;
  moonZ = 0;

  // 'destroy the universe' gimmick
  destroyStep: 0 | 1 | 2 = 0;
  destroying = false;
  gameOver = false;

  constructor(
    private ngZone: NgZone,
    private cdr: ChangeDetectorRef,
    private translate: TranslateService,
    private backgroundSceneService: BackgroundSceneService,
    private spaceSceneService: SpaceSceneService,
    private techNavigation: TechNavigationService,
    readonly planet: PlanetService,
    readonly moonService: MoonService
  ) {
    this.translate.addLangs(['en', 'de']);
    this.translate.setDefaultLang('en');
    this.translate.use('en');
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, '0');
    const d = String(now.getDate()).padStart(2, '0');
    this.currentDate = `${y}.${m}.${d}`;
  }

  ngAfterViewInit(): void {
    this.ngZone.runOutsideAngular(() => {
      this.initScenes();
      this.setupEventListeners();
      this.animate();
    });
  }

  ngOnDestroy(): void {
    cancelAnimationFrame(this.animationId);
    this.backgroundSceneService.dispose();
    this.spaceSceneService.dispose();
    this.removeEventListeners();
  }

  private initScenes(): void {
    this.backgroundSceneService.init(this.canvasRef.nativeElement);
    this.spaceSceneService.init(this.sceneCanvasRef.nativeElement);
  }

  private setupEventListeners(): void {
    window.addEventListener('mousemove', this.onMouseMove);
    window.addEventListener('resize', this.onResize);
    this.sceneCanvasRef.nativeElement.addEventListener('click', this.onSceneClick);
    this.sceneCanvasRef.nativeElement.addEventListener('mousemove', this.onSceneHover);
    this.sceneCanvasRef.nativeElement.addEventListener('pointerdown', this.onSceneDragStart);
    window.addEventListener('pointermove', this.onSceneDrag);
    window.addEventListener('pointerup', this.onSceneDragEnd);
    window.addEventListener('pointercancel', this.onSceneDragEnd);
  }

  private removeEventListeners(): void {
    window.removeEventListener('mousemove', this.onMouseMove);
    window.removeEventListener('resize', this.onResize);
    this.sceneCanvasRef?.nativeElement.removeEventListener('click', this.onSceneClick);
    this.sceneCanvasRef?.nativeElement.removeEventListener('mousemove', this.onSceneHover);
    this.sceneCanvasRef?.nativeElement.removeEventListener('pointerdown', this.onSceneDragStart);
    window.removeEventListener('pointermove', this.onSceneDrag);
    window.removeEventListener('pointerup', this.onSceneDragEnd);
    window.removeEventListener('pointercancel', this.onSceneDragEnd);
  }

  private animate = (): void => {
    this.animationId = requestAnimationFrame(this.animate);
    const t = (Date.now() - this.clock) / 1000;

    this.backgroundSceneService.animate(t);
    this.spaceSceneService.animate();
    this.contact?.animate(t);

    const now = Date.now();
    if (now - this.lastMoonUpdate >= 1000) {
      this.lastMoonUpdate = now;
      const moonPos = this.moonService.getPosition();
      this.moonX = Math.round(moonPos.x * 1000) / 1000;
      this.moonY = Math.round(moonPos.y * 1000) / 1000;
      this.moonZ = Math.round(moonPos.z * 1000) / 1000;
      this.cdr.detectChanges();
    }
  };

  scan(): void {
    this.planet.scan();
    this.showScanControls();
  }

  private showScanControls(): void {
    afterNextRender(() => {
      if (window.matchMedia('(max-width: 960px)').matches) {
        this.controls.nativeElement.scrollIntoView({ block: 'nearest' });
      }
    }, { injector: this.injector });
  }

  private onSceneClick = (e: MouseEvent): void => {
    const previous = this.planet.selected();
    this.spaceSceneService.handleClick(e, this.sceneCanvasRef.nativeElement);
    if (previous !== this.planet.selected()) this.showScanControls();
  };

  private onSceneHover = (e: MouseEvent): void => {
    this.spaceSceneService.handleHover(e, this.sceneCanvasRef.nativeElement);
  };

  private onSceneDragStart = (e: MouseEvent): void => {
    this.spaceSceneService.handleDragStart(e, this.sceneCanvasRef.nativeElement);
  };

  private onSceneDrag = (e: MouseEvent): void => {
    this.spaceSceneService.handleDrag(e, this.sceneCanvasRef.nativeElement);
  };

  private onSceneDragEnd = (): void => {
    this.spaceSceneService.handleDragEnd(this.sceneCanvasRef.nativeElement);
  };

  private onMouseMove = (e: MouseEvent): void => {
    this.backgroundSceneService.handleMouseMove(e);
  };

  private onResize = (): void => {
    this.backgroundSceneService.resize();
  };

  toggleLang(): void {
    this.currentLang = this.currentLang === 'en' ? 'de' : 'en';
    this.translate.use(this.currentLang);
  }

  navigateToTech(tech: string): void {
    this.scrollToSection('projects');
    this.techNavigation.navigateToTech(tech);
  }

  scrollToSection(section: 'projects' | 'hobbies' | 'contact'): void {
    document.getElementById(section + '-section')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  openDestroyDialog(): void {
    if (this.destroying) return;
    this.destroyStep = 1;
  }

  cancelDestroy(): void {
    this.destroyStep = 0;
  }

  confirmDestroyStep1(): void {
    this.destroyStep = 2;
  }

  confirmDestroy(): void {
    this.destroyStep = 0;
    this.destroying = true;

    this.ngZone.runOutsideAngular(() => {
      // First the stars explode and vanish faster and faster...
      this.backgroundSceneService.explode();
      // ...then, as the last step, the planet collapses.
      setTimeout(() => this.spaceSceneService.collapse(), 2200);
      // ...finally everything goes dark and the game over screen appears.
      setTimeout(() => {
        this.gameOver = true;
        this.cdr.detectChanges();
      }, 4000);
    });
  }

  restartUniverse(): void {
    window.location.reload();
  }
}
