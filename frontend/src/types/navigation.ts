import type { LucideIcon } from "lucide-react";

export interface NavSubItem {
  id: string;
  title: string;
  path: string;
  badge?: string;
  isReady?: boolean;
}

export interface NavCategory {
  id: string;
  title: string;
  path?: string;
  icon?: LucideIcon;
  subtopics?: NavSubItem[];
  isExpandedDefault?: boolean;
}

export interface NavigationSection {
  title?: string;
  items: NavCategory[];
}
