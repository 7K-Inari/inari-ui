import type { LucideIcon } from "lucide-react";
import {
  BookOpen,
  Boxes,
  CheckCircle2,
  Circle,
  Cloud,
  FileClock,
  Grid2X2,
  KeyRound,
  LayoutDashboard,
  Layers,
  Puzzle,
  Server,
  Settings,
  Ship,
  Workflow,
} from "lucide-react";

export interface NavItem {
  label: string;
  path: string;
  icon: LucideIcon;
}

export interface NavSection {
  title?: string;
  items: NavItem[];
}

export const NAV_SECTIONS: NavSection[] = [
  {
    items: [{ label: "Overview", path: "overview", icon: LayoutDashboard }],
  },
  {
    title: "Deliver",
    items: [
      { label: "Catalog", path: "catalog", icon: BookOpen },
      { label: "Deploys", path: "deploys", icon: Ship },
      { label: "Templates", path: "templates", icon: Layers },
      { label: "Approvals", path: "approvals", icon: CheckCircle2 },
    ],
  },
  {
    title: "Operate",
    items: [
      { label: "Clusters", path: "clusters", icon: Server },
      { label: "Fleet", path: "fleet", icon: Grid2X2 },
      { label: "Cloud Accounts", path: "cloud-accounts", icon: Cloud },
      { label: "Tenant Zones", path: "tenant-zones", icon: Boxes },
      { label: "Resources", path: "resources", icon: Circle },
    ],
  },
  {
    title: "Govern",
    items: [
      { label: "Platform", path: "platform", icon: Workflow },
      { label: "Access", path: "access", icon: KeyRound },
      { label: "Audit Log", path: "audit-log", icon: FileClock },
      { label: "Extensions", path: "extensions", icon: Puzzle },
      { label: "Settings", path: "settings", icon: Settings },
    ],
  },
];
