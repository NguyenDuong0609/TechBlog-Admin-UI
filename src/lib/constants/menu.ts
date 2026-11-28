import {
    LayoutDashboard,
    FileText,
    FolderOpen,
    Tags,
    Users,
    User,
    Settings,
    BarChart3,
    Award,
    SlidersHorizontal,
    Globe,
    ShieldCheck,
    MessageSquare,
    Layers,
    type LucideIcon,
} from "lucide-react";

export interface MenuItem {
    label: string;
    icon: LucideIcon;
    href: string;
    badge?: string | number;
    children?: MenuItem[];
}

export const adminMenuGroups = [
    {
        title: "Main",
        items: [
            {
                label: "Dashboard",
                icon: LayoutDashboard,
                href: "/admin/dashboard",
            },
        ],
    },
    {
        title: "Publishing",
        items: [
            {
                label: "Posts",
                icon: FileText,
                href: "/admin/posts",
            },
            {
                label: "Series",
                icon: Layers,
                href: "/admin/series",
            },
            {
                label: "Categories",
                icon: FolderOpen,
                href: "/admin/categories",
            },
            {
                label: "Tags",
                icon: Tags,
                href: "/admin/tags",
            },
            {
                label: "Comments",
                icon: MessageSquare,
                href: "/admin/comments",
            },
        ],
    },
    {
        title: "Insights",
        items: [
            {
                label: "Analytics",
                icon: BarChart3,
                href: "/admin/analytics",
            },
            {
                label: "Content Quality",
                icon: Award,
                href: "/admin/content-quality",
            },
            {
                label: "SEO Audit",
                icon: Globe,
                href: "/admin/seo",
            },
        ],
    },
    {
        title: "Platform",
        items: [
            {
                label: "Users",
                icon: Users,
                href: "/admin/users",
            },
            {
                label: "Profile",
                icon: User,
                href: "/admin/profile",
            },
            {
                label: "Settings",
                icon: Settings,
                href: "/admin/settings",
            },
            {
                label: "System",
                icon: SlidersHorizontal,
                href: "/admin/system-settings",
            },
            {
                label: "Access Control",
                icon: ShieldCheck,
                href: "/admin/rbac",
            },
        ],
    },
];

export const adminMenu = adminMenuGroups.flatMap((g) => g.items);

export type { LucideIcon };
