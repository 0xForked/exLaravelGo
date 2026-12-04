import { Link } from '@inertiajs/react';
import type { Paginator } from '@/types/pos';

function cleanLabel(label: string): string {
    return label.replace(/&laquo;\s*/g, '← ').replace(/\s*&raquo;/g, ' →');
}

export default function Pagination<T>({ paginator }: { paginator: Paginator<T> }) {
    if (paginator.last_page <= 1) {
        return null;
    }

    return (
        <div className="flex flex-wrap items-center justify-between gap-4 border-t border-slate-200 px-5 py-3.5 text-sm">
            <p className="text-slate-500 tabular-nums">
                Showing <span className="font-medium text-slate-900">{paginator.from ?? 0}</span> to{' '}
                <span className="font-medium text-slate-900">{paginator.to ?? 0}</span> of{' '}
                <span className="font-medium text-slate-900">{paginator.total}</span> results
            </p>
            <nav className="flex flex-wrap items-center gap-1" aria-label="Pagination">
                {paginator.links.map((link, index) => {
                    const text = cleanLabel(link.label);
                    if (!link.url) {
                        return (
                            <span
                                key={`${link.label}-${index}`}
                                className="rounded-lg px-3 py-1.5 text-xs font-medium text-slate-400"
                            >
                                {text}
                            </span>
                        );
                    }

                    return (
                        <Link
                            key={`${link.label}-${index}`}
                            href={link.url}
                            preserveScroll
                            className={`rounded-lg px-3 py-1.5 text-xs font-medium transition tabular-nums ${
                                link.active
                                    ? 'bg-slate-900 text-white shadow-xs'
                                    : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                            }`}
                        >
                            {text}
                        </Link>
                    );
                })}
            </nav>
        </div>
    );
}
