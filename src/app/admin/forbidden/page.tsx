export default function ForbiddenPage() {
    return (
        <section className="mx-auto max-w-xl rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
            <h1 className="text-xl font-bold text-slate-900">Access unavailable</h1>
            <p className="mt-2 text-sm text-slate-500">
                This module is not available for the current project or account.
            </p>
        </section>
    );
}
