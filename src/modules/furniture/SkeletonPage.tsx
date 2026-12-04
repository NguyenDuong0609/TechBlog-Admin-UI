export interface SkeletonPageProps {
    title: string;
}

export default function SkeletonPage({ title }: SkeletonPageProps) {
    return (
        <section className="space-y-5">
            <header>
                <h1 className="text-2xl font-bold text-slate-900">{title}</h1>
                <p className="mt-1 text-sm text-slate-500">
                    This Furniture module is ready for its project API integration.
                </p>
            </header>
            <div className="rounded-xl border border-dashed border-slate-300 bg-white p-8 text-sm text-slate-500">
                No {title.toLowerCase()} data is loaded yet.
            </div>
        </section>
    );
}
