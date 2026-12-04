"use client";

import {
  Award,
  BarChart3,
  Bell,
  BookOpen,
  Boxes,
  Database,
  FileText,
  FolderOpen,
  Globe,
  History,
  Layers,
  LayoutDashboard,
  Lightbulb,
  MessageSquare,
  Package,
  Settings,
  ShieldCheck,
  ShoppingCart,
  SlidersHorizontal,
  Tags,
  User,
  Users,
  type LucideIcon,
} from "lucide-react";

const MODULE_ICONS: Record<string, LucideIcon> = {
  dashboard: LayoutDashboard,
  posts: FileText,
  "shadcn-posts": FileText,
  series: Layers,
  categories: FolderOpen,
  tags: Tags,
  comments: MessageSquare,
  "content-sources": Database,
  "flash-cards": BookOpen,
  topics: Lightbulb,
  analytics: BarChart3,
  "content-quality": Award,
  seo: Globe,
  users: Users,
  notifications: Bell,
  profile: User,
  settings: Settings,
  "system-settings": SlidersHorizontal,
  rbac: ShieldCheck,
  audit: History,
  products: Package,
  orders: ShoppingCart,
  customers: Users,
  reports: BarChart3,
};

export function getModuleIcon(key: string): LucideIcon {
  return MODULE_ICONS[key] ?? Boxes;
}
