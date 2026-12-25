import {
  Activity,
  BarChart3,
  Coins,
  Cpu,
  Gauge,
  LayoutDashboard,
  Network,
  Route,
  Server,
  Settings,
  ShieldCheck,
  Terminal,
  type LucideIcon,
} from 'lucide-react';

export interface NavItem {
  id: string;
  label: string;
  path: string;
  icon: LucideIcon;
  section: 'Core' | 'Control Plane' | 'Intelligence' | 'Operations & Tools';
}

export const NAV_ITEMS: NavItem[] = [
  { id: 'overview', label: 'Overview', path: '/', icon: LayoutDashboard, section: 'Core' },
  { id: 'gateway', label: 'AI Gateway', path: '/gateway', icon: Network, section: 'Core' },
  {
    id: 'providers',
    label: 'Providers & Models',
    path: '/providers',
    icon: Server,
    section: 'Control Plane',
  },
  {
    id: 'policies',
    label: 'Routing Policies',
    path: '/policies',
    icon: Route,
    section: 'Control Plane',
  },
  {
    id: 'reliability',
    label: 'Reliability',
    path: '/reliability',
    icon: ShieldCheck,
    section: 'Control Plane',
  },
  {
    id: 'token-intel',
    label: 'Token Intelligence',
    path: '/intelligence/tokens',
    icon: BarChart3,
    section: 'Intelligence',
  },
  {
    id: 'perf-intel',
    label: 'Performance Intelligence',
    path: '/intelligence/performance',
    icon: Gauge,
    section: 'Intelligence',
  },
  {
    id: 'model-intel',
    label: 'Model Intelligence',
    path: '/intelligence/models',
    icon: Cpu,
    section: 'Intelligence',
  },
  {
    id: 'cost-intel',
    label: 'Cost Intelligence',
    path: '/intelligence/costs',
    icon: Coins,
    section: 'Intelligence',
  },
  {
    id: 'telemetry',
    label: 'Telemetry',
    path: '/telemetry',
    icon: Activity,
    section: 'Operations & Tools',
  },
  {
    id: 'playground',
    label: 'Playground',
    path: '/playground',
    icon: Terminal,
    section: 'Operations & Tools',
  },
  {
    id: 'settings',
    label: 'Settings',
    path: '/settings',
    icon: Settings,
    section: 'Operations & Tools',
  },
];

export const NAV_SECTIONS: Array<NavItem['section']> = [
  'Core',
  'Control Plane',
  'Intelligence',
  'Operations & Tools',
];
