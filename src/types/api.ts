export interface ApiResponse<T = unknown> {
    statusCode: number;
    message: string;
    data: T;
    errors: string[] | null;
    errorCode: string | null;
}

export interface FindAllResponse<T> {
    items: T[];
    count: number;
}

export type PostStatus = "DRAFT" | "PENDING" | "SCHEDULED" | "PUBLISHED" | "ARCHIVED";
export type PostLevel = "basic" | "series" | "lab" | "advanced";
export type UserRoleName = "Admin" | "Author" | "User" | "TeamLeader";

export interface PermissionItem {
    id: string;
    code: string;
    description?: string;
}

export interface UserRole {
    id: string;
    role: UserRoleName | string;
    name?: string;
    description?: string;
    permissions?: PermissionItem[];
    created_at?: string;
    updated_at?: string;
}

export interface PostModerationLog {
    id: string;
    postId: string;
    action: "SUBMITTED" | "APPROVED" | "REJECTED" | "ARCHIVED" | "RESTORED" | "WITHDRAWN" | "PUBLISHED" | "SCHEDULED" | "SCHEDULE_CANCELLED";
    actorId?: string | null;
    actor?: User | null;
    reason?: string | null;
    created_at: string;
}

export interface PostRevision {
    id: string;
    postId: string;
    version: number;
    title: string;
    content: Record<string, unknown> | string;
    excerpt?: string | null;
    status: PostStatus;
    createdBy?: string | null;
    created_at: string;
}

export interface NotificationItem {
    id: string;
    type: string;
    title: string;
    message?: string;
    data?: Record<string, unknown>;
    isRead: boolean;
    userId: string;
    actorId?: string | null;
    created_at: string;
}

export interface User {
    id: string;
    email: string;
    permissions?: string[];
    username: string;
    first_name: string;
    last_name: string;
    phone_number?: string;
    avatar?: string;
    bio?: string;
    website?: string;
    socialLinks?: Record<string, string>;
    isActive: boolean;
    isEmailVerified: boolean;
    isTwoFactorAuthenticationEnabled?: boolean;
    authProvider?: "local" | "google";
    role: UserRole | string;
    created_at: string;
    updated_at: string;
}

export interface Category {
    id: string;
    name: string;
    slug: string;
    description?: string;
    color?: string;
    icon?: string;
    postCount: number;
    created_at?: string;
    updated_at?: string;
}

export interface PostModerationLog {
    id: string;
    postId: string;
    action: "SUBMITTED" | "APPROVED" | "REJECTED" | "ARCHIVED" | "RESTORED" | "WITHDRAWN" | "PUBLISHED" | "SCHEDULED" | "SCHEDULE_CANCELLED";
    actorId?: string | null;
    actor?: User | null;
    reason?: string | null;
    created_at: string;
}

export interface PostRevision {
    id: string;
    postId: string;
    version: number;
    title: string;
    content: Record<string, unknown> | string;
    excerpt?: string | null;
    status: PostStatus;
    createdBy?: string | null;
    created_at: string;
}

export interface NotificationItem {
    id: string;
    type: string;
    title: string;
    message?: string;
    data?: Record<string, unknown>;
    isRead: boolean;
    userId: string;
    actorId?: string | null;
    created_at: string;
}

export interface Tag {
    id: string;
    name: string;
    slug: string;
    usageCount: number;
    created_at?: string;
    updated_at?: string;
}

export interface PostModerationLog {
    id: string;
    postId: string;
    action: "SUBMITTED" | "APPROVED" | "REJECTED" | "ARCHIVED" | "RESTORED" | "WITHDRAWN" | "PUBLISHED" | "SCHEDULED" | "SCHEDULE_CANCELLED";
    actorId?: string | null;
    actor?: User | null;
    reason?: string | null;
    created_at: string;
}

export interface PostRevision {
    id: string;
    postId: string;
    version: number;
    title: string;
    content: Record<string, unknown> | string;
    excerpt?: string | null;
    status: PostStatus;
    createdBy?: string | null;
    created_at: string;
}

export interface NotificationItem {
    id: string;
    type: string;
    title: string;
    message?: string;
    data?: Record<string, unknown>;
    isRead: boolean;
    userId: string;
    actorId?: string | null;
    created_at: string;
}

export interface Post {
    id: string;
    title: string;
    slug: string;
    content: Record<string, unknown> | string;
    excerpt?: string;
    coverImage?: string;
    status: PostStatus;
    level: PostLevel;
    viewCount: number;
    readingTime: number;
    reactionCount: number;
    commentCount: number;
    isFeatured: boolean;
    isEditorsChoice: boolean;
    publishedAt?: string | null;
    submittedAt?: string | null;
    scheduledAt?: string | null;
    approvedById?: string | null;
    approvedAt?: string | null;
    withdrawnFromReview?: boolean;
    metaTitle?: string;
    metaDescription?: string;
    rejectReason?: string | null;
    authorId: string;
    author?: User;
    categoryId?: string | null;
    category?: Category | null;
    tags?: Tag[];
    created_at: string;
    updated_at: string;
}

export interface DashboardStats {
    totalUsers?: number;
    totalPosts: number;
    publishedPosts: number;
    pendingPosts: number;
    draftPosts: number;
    totalCategories?: number;
    totalTags?: number;
    totalViews: number;
    totalComments: number;
    totalReactions: number;
}

export interface SettingItem {
    id?: string;
    key: string;
    value: unknown;
    description?: string;
    isPublic: boolean;
    created_at?: string;
    updated_at?: string;
}

export interface PostModerationLog {
    id: string;
    postId: string;
    action: "SUBMITTED" | "APPROVED" | "REJECTED" | "ARCHIVED" | "RESTORED" | "WITHDRAWN" | "PUBLISHED" | "SCHEDULED" | "SCHEDULE_CANCELLED";
    actorId?: string | null;
    actor?: User | null;
    reason?: string | null;
    created_at: string;
}

export interface PostRevision {
    id: string;
    postId: string;
    version: number;
    title: string;
    content: Record<string, unknown> | string;
    excerpt?: string | null;
    status: PostStatus;
    createdBy?: string | null;
    created_at: string;
}

export interface NotificationItem {
    id: string;
    type: string;
    title: string;
    message?: string;
    data?: Record<string, unknown>;
    isRead: boolean;
    userId: string;
    actorId?: string | null;
    created_at: string;
}

export interface SeriesPost {
    id: string;
    seriesId: string;
    postId: string;
    order: number;
    post?: Post;
}

export interface Series {
    id: string;
    title: string;
    slug: string;
    description?: string;
    coverImage?: string;
    authorId: string;
    author?: User;
    seriesPosts?: SeriesPost[];
    created_at: string;
    updated_at: string;
}

export interface CommentNode {
    id: string;
    content: string;
    postId: string;
    authorId: string;
    author?: User;
    parentId?: string | null;
    isHidden?: boolean;
    hiddenReason?: string | null;
    children?: CommentNode[];
    created_at: string;
    updated_at: string;
}

export interface AuditEvent {
    id: string;
    eventType: "security" | "business" | string;
    action: string;
    actorUserId?: string;
    subjectUserId?: string;
    resourceType?: string;
    resourceId?: string;
    metadata?: Record<string, unknown>;
    created_at: string;
}

export function getUserFullName(user?: Partial<User> | null): string {
    if (!user) return "Unknown";
    const full = [user.first_name, user.last_name].filter(Boolean).join(" ").trim();
    return full || user.username || user.email || "Unknown";
}

export function getUserRoleName(role?: UserRole | string | null): string {
    if (!role) return "User";
    if (typeof role === "string") return role;
    return role.role || role.name || "User";
}

