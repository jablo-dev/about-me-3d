export type ProjectState = 'ongoing' | 'ongoing-main-focus' | 'finished' | 'canceled' | 'experience';

export interface ProjectCard {
  id: string;
  title: string;
  state: ProjectState;
  techstack: string[];
  url?: string;
}

export const PROJECT_CARDS: ProjectCard[] = [
  {
    id: 'saas',
    title: 'projects.saas.title',
    state: 'ongoing-main-focus',
    techstack: ['Angular', 'NgRx', 'nginx', 'PrimeNG', 'Tailwind', 'TypeScript', 'HTML', 'CSS', 'SpringBoot', 'Java', 'Jest', 'Git'],
  },
  {
    id: 'wintools',
    title: 'projects.wintools.title',
    state: 'finished',
    techstack: ['Uniface', 'C#', '.NET', 'Windows Forms', 'Microsoft Word'],
  },
  {
    id: 'legacyweb',
    title: 'projects.legacyweb.title',
    state: 'ongoing',
    techstack: ['HTML', 'CSS', 'JavaScript', 'jQuery', 'PHP'],
  },
  {
    id: 'ggdb',
    title: 'projects.ggdb.title',
    state: 'ongoing',
    techstack: ['Angular', 'PHP', 'MySQL', 'REST API', 'TypeScript', 'HTML', 'CSS'],
    url: 'https://ggdb.app',
  },
  {
    id: 'gamedev',
    title: 'projects.gamedev.title',
    state: 'ongoing',
    techstack: ['Unreal Engine', 'Unreal 5', 'Blueprints', 'Unity', 'C#', 'Godot 4', 'GDScript', 'Blender', 'Aseprite'],
  },
  {
    id: 'agile',
    title: 'projects.agile.title',
    state: 'ongoing',
    techstack: ['Scrum', 'Kanban', 'Daily Standup', 'Retrospective', 'Agile', 'Teamwork'],
  },
  {
    id: 'aidev',
    title: 'projects.aidev.title',
    state: 'ongoing',
    techstack: ['GitHub Copilot', 'Claude CLI', 'Junie', 'MCP Server'],
  },
  {
    id: 'aboutme',
    title: 'projects.aboutme.title',
    state: 'finished',
    techstack: ['Angular', 'HTML', 'CSS', 'OpenGL', 'WebGL', 'ThreeJS'],
  },
  {
    id: 'systems',
    title: 'projects.systems.title',
    state: 'experience',
    techstack: ['PC', 'LAN', 'Windows', 'macOS', 'Linux', 'CachyOS', 'RAID', 'VMs'],
  },
];
