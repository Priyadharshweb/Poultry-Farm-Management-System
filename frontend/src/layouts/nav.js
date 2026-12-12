import {
  LayoutDashboard, Warehouse, Building2, Bird, Dna, Wheat, PackageMinus, HeartCrack, Syringe, Egg,
  Boxes, BadgeIndianRupee, ClipboardList, Truck, FileBarChart, Settings, ShieldCheck,
} from 'lucide-react';

export const NAV = [
  { group: 'Overview', items: [{ to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard, end: true }] },
  {
    group: 'Farm operations',
    items: [
      { to: '/farms', label: 'Farm Management', icon: Warehouse },
      { to: '/sheds', label: 'Shed Management', icon: Building2 },
      { to: '/flocks', label: 'Flock Management', icon: Bird },
      { to: '/breeds', label: 'Breed Management', icon: Dna },
    ],
  },
  {
    group: 'Feed & health',
    items: [
      { to: '/feed', label: 'Feed Management', icon: Wheat },
      { to: '/feed-issues', label: 'Feed Issues', icon: PackageMinus },
      { to: '/mortality', label: 'Mortality Tracking', icon: HeartCrack },
      { to: '/vaccinations', label: 'Vaccination Management', icon: Syringe },
    ],
  },
  {
    group: 'Production & sales',
    items: [
      { to: '/eggs', label: 'Egg Production', icon: Egg },
      { to: '/egg-stock', label: 'Egg Stock', icon: Boxes },
      { to: '/bird-sales', label: 'Bird Sales', icon: BadgeIndianRupee },
    ],
  },
  {
    group: 'Procurement',
    items: [
      { to: '/purchase-orders', label: 'Feed Purchase Orders', icon: ClipboardList },
      { to: '/suppliers', label: 'Suppliers', icon: Truck },
    ],
  },
  {
    group: 'Insights',
    items: [
      { to: '/reports', label: 'Reports', icon: FileBarChart },
      { to: '/settings', label: 'Settings', icon: Settings },
    ],
  },
  { group: 'Administration', adminOnly: true, items: [{ to: '/admin', label: 'Users & Farm Owners', icon: ShieldCheck }] },
];

export const TITLES = Object.fromEntries(NAV.flatMap((g) => g.items.map((i) => [i.to, i.label])));
