export type ToastType = "success" | "error" | "info" | "warning";

export interface ToastItem {
    id: string;
    type: ToastType;
    title?: string;
    message: string;
}

type Listener = (toasts: ToastItem[]) => void;

let toasts: ToastItem[] = [];
const listeners = new Set<Listener>();

function emit() {
    listeners.forEach((listener) => listener([...toasts]));
}

function addToast(type: ToastType, message: string, title?: string, durationMs = 4000) {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    toasts = [...toasts, { id, type, title, message }];
    emit();

    if (durationMs > 0) {
        setTimeout(() => {
            dismissToast(id);
        }, durationMs);
    }
    return id;
}

export function dismissToast(id: string) {
    toasts = toasts.filter((t) => t.id !== id);
    emit();
}

export function subscribeToasts(listener: Listener): () => void {
    listeners.add(listener);
    listener([...toasts]);
    return () => {
        listeners.delete(listener);
    };
}

export const toast = {
    success: (message: string, title?: string) => addToast("success", message, title),
    error: (message: string, title?: string) => addToast("error", message, title, 5500),
    info: (message: string, title?: string) => addToast("info", message, title),
    warning: (message: string, title?: string) => addToast("warning", message, title, 5000),
    dismiss: dismissToast,
};

