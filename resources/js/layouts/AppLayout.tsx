import { Link, usePage } from '@inertiajs/react';
import { useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import type { SharedProps } from '@/types/pos';

interface AppLayoutProps {
    title: string;
    subtitle?: string;
    actions?: ReactNode;
    fullBleed?: boolean;
    children: ReactNode;
}

interface NavItem {
    label: string;
    href: string;
    matchPrefix: string;
    highlight?: boolean;
    adminOnly?: boolean;
    icon: ReactNode;
}

const navItems: NavItem[] = [
    {
        label: 'POS Terminal',
        href: '/pos',
        matchPrefix: '/pos',
        highlight: true,
        icon: (
            <svg className="block size-5" viewBox="0 0 20 20" fill="currentColor">
                <path d="M2.5 4A1.5 1.5 0 0 0 1 5.5V6h18v-.5A1.5 1.5 0 0 0 17.5 4h-15ZM19 8.5H1v6A1.5 1.5 0 0 0 2.5 16h15a1.5 1.5 0 0 0 1.5-1.5v-6ZM3 13.25a.75.75 0 0 1 .75-.75h1.5a.75.75 0 0 1 0 1.5h-1.5a.75.75 0 0 1-.75-.75Zm4.75-.75a.75.75 0 0 0 0 1.5h3.5a.75.75 0 0 0 0-1.5h-3.5Z" />
            </svg>
        ),
    },
    {
        label: 'Dashboard',
        href: '/dashboard',
        matchPrefix: '/dashboard',
        icon: (
            <svg className="block size-5" viewBox="0 0 20 20" fill="currentColor">
                <path d="M2.5 3A1.5 1.5 0 0 0 1 4.5v4A1.5 1.5 0 0 0 2.5 10h4A1.5 1.5 0 0 0 8 8.5v-4A1.5 1.5 0 0 0 6.5 3h-4Zm9 0A1.5 1.5 0 0 0 10 4.5v7a1.5 1.5 0 0 0 1.5 1.5h4a1.5 1.5 0 0 0 1.5-1.5v-7A1.5 1.5 0 0 0 15.5 3h-4Zm-9 9A1.5 1.5 0 0 0 1 13.5v2A1.5 1.5 0 0 0 2.5 17h4A1.5 1.5 0 0 0 8 15.5v-2A1.5 1.5 0 0 0 6.5 12h-4Zm9 3a1.5 1.5 0 0 0-1.5 1.5v.5a1 1 0 0 0 1 1h5a1 1 0 0 0 1-1v-.5a1.5 1.5 0 0 0-1.5-1.5h-4Z" />
            </svg>
        ),
    },
    {
        label: 'Transactions',
        href: '/transactions',
        matchPrefix: '/transactions',
        icon: (
            <svg className="block size-5" viewBox="0 0 20 20" fill="currentColor">
                <path
                    fillRule="evenodd"
                    d="M4.5 2A1.5 1.5 0 0 0 3 3.5v13A1.5 1.5 0 0 0 4.5 18h11a1.5 1.5 0 0 0 1.5-1.5V7.621a1.5 1.5 0 0 0-.44-1.06l-4.12-4.122A1.5 1.5 0 0 0 11.378 2H4.5Zm2.25 8.5a.75.75 0 0 0 0 1.5h6.5a.75.75 0 0 0 0-1.5h-6.5Zm0 3a.75.75 0 0 0 0 1.5h6.5a.75.75 0 0 0 0-1.5h-6.5Z"
                    clipRule="evenodd"
                />
            </svg>
        ),
    },
    {
        label: 'Products & Stock',
        href: '/products',
        matchPrefix: '/products',
        icon: (
            <svg className="block size-5" viewBox="0 0 20 20" fill="currentColor">
                <path d="M10.362 1.093a.75.75 0 0 0-.724 0L2.523 5.018 10 9.143l7.477-4.125-7.115-3.925ZM18 6.443l-7.25 4v8.25l6.862-3.786A.75.75 0 0 0 18 14.25V6.443ZM9.25 18.693v-8.25l-7.25-4v7.807a.75.75 0 0 0 .388.657l6.862 3.786Z" />
            </svg>
        ),
    },
    {
        label: 'Customers',
        href: '/customers',
        matchPrefix: '/customers',
        icon: (
            <svg className="block size-5" viewBox="0 0 20 20" fill="currentColor">
                <path d="M10 8a3 3 0 1 0 0-6 3 3 0 0 0 0 6ZM3.465 14.493a1.23 1.23 0 0 0 .41 1.412A9.957 9.957 0 0 0 10 18c2.31 0 4.438-.784 6.131-2.1.43-.333.604-.903.408-1.41a7.002 7.002 0 0 0-13.074.003Z" />
            </svg>
        ),
    },
    {
        label: 'Users & Staff',
        href: '/users',
        matchPrefix: '/users',
        adminOnly: true,
        icon: (
            <svg className="block size-5" viewBox="0 0 20 20" fill="currentColor">
                <path d="M7 8a3 3 0 1 0 0-6 3 3 0 0 0 0 6ZM14.5 9a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5ZM1.615 16.428a1.224 1.224 0 0 1-.569-1.175 6.002 6.002 0 0 1 11.908 0c.058.467-.172.92-.57 1.174A9.953 9.953 0 0 1 7 18a9.953 9.953 0 0 1-5.385-1.572ZM14.5 16h-.106c.07-.297.088-.611.048-.933a7.47 7.47 0 0 0-1.588-3.755 4.502 4.502 0 0 1 5.874 2.636.818.818 0 0 1-.36.98A7.465 7.465 0 0 1 14.5 16Z" />
            </svg>
        ),
    },
];

export default function AppLayout({ title, subtitle, actions, fullBleed = false, children }: AppLayoutProps) {
    const page = usePage<SharedProps>();
    const user = page.props.auth?.user;
    const currentUrl = page.url;
    const rawToast = page.flash?.toast;
    const toastMessage = typeof rawToast === 'string' ? rawToast : null;

    const [dismissedToast, setDismissedToast] = useState<string | null>(null);
    const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

    useEffect(() => {
        setDismissedToast(null);
    }, [toastMessage]);

    const visibleItems = navItems.filter((item) => !item.adminOnly || user?.isAdmin);

    return (
        <div className="flex min-h-screen bg-slate-50 text-slate-900">
            <aside className="no-print hidden w-64 shrink-0 flex-col border-r border-slate-200 bg-slate-950 text-slate-200 lg:flex">
                <div className="flex items-center gap-3 border-b border-white/10 px-5 py-5">
                    <div className="flex size-9 items-center justify-center rounded-xl bg-emerald-500 font-bold text-slate-950 shadow-xs">
                        EX
                    </div>
                    <div className="min-w-0">
                        <p className="truncate text-sm font-semibold tracking-tight text-white">EXLA Point of Sale</p>
                        <p className="truncate text-xs text-slate-400">Retail & Inventory Suite</p>
                    </div>
                </div>

                <nav className="flex-1 space-y-1 px-3 py-4" aria-label="Main navigation">
                    {visibleItems.map((item) => {
                        const active = currentUrl.startsWith(item.matchPrefix);
                        return (
                            <Link
                                key={item.href}
                                href={item.href}
                                prefetch
                                className={`flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition ${
                                    active
                                        ? item.highlight
                                            ? 'bg-emerald-500 text-slate-950 shadow-xs'
                                            : 'bg-white/12 text-white'
                                        : item.highlight
                                          ? 'border border-emerald-500/30 bg-emerald-500/10 text-emerald-300 hover:bg-emerald-500/20'
                                          : 'text-slate-400 hover:bg-white/6 hover:text-white'
                                }`}
                            >
                                {item.icon}
                                <span>{item.label}</span>
                            </Link>
                        );
                    })}
                </nav>

                {user && (
                    <div className="border-t border-white/10 p-4">
                        <div className="rounded-xl bg-white/5 p-3">
                            <div className="flex items-center justify-between gap-2">
                                <p className="truncate text-sm font-medium text-white">{user.name}</p>
                                <span className="shrink-0 rounded-md bg-emerald-500/15 px-2 py-0.5 text-[11px] font-semibold tracking-wide text-emerald-300 uppercase">
                                    {user.role}
                                </span>
                            </div>
                            <p className="mt-0.5 truncate text-xs text-slate-400">{user.email}</p>
                            <Link
                                href="/logout"
                                method="post"
                                as="button"
                                className="mt-3 flex w-full items-center justify-center gap-2 rounded-lg border border-white/10 bg-white/5 px-3 py-1.5 text-xs font-medium text-slate-300 transition hover:bg-white/10 hover:text-white"
                            >
                                Sign out
                            </Link>
                        </div>
                    </div>
                )}
            </aside>

            <div className="flex min-w-0 flex-1 flex-col">
                <header className="no-print sticky top-0 z-20 flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 bg-white/95 px-4 py-3.5 backdrop-blur-xs sm:px-6">
                    <div className="flex min-w-0 items-center gap-3">
                        <button
                            type="button"
                            onClick={() => setMobileMenuOpen((prev) => !prev)}
                            aria-label="Toggle navigation"
                            className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-100 lg:hidden"
                        >
                            <svg className="block size-5" viewBox="0 0 20 20" fill="currentColor">
                                <path
                                    fillRule="evenodd"
                                    d="M2 4.75A.75.75 0 0 1 2.75 4h14.5a.75.75 0 0 1 0 1.5H2.75A.75.75 0 0 1 2 4.75ZM2 10a.75.75 0 0 1 .75-.75h14.5a.75.75 0 0 1 0 1.5H2.75A.75.75 0 0 1 2 10Zm0 5.25a.75.75 0 0 1 .75-.75h14.5a.75.75 0 0 1 0 1.5H2.75a.75.75 0 0 1-.75-.75Z"
                                    clipRule="evenodd"
                                />
                            </svg>
                        </button>
                        <div className="min-w-0">
                            <h1 className="truncate text-lg font-semibold tracking-tight text-slate-900">{title}</h1>
                            {subtitle && <p className="truncate text-xs text-slate-500">{subtitle}</p>}
                        </div>
                    </div>
                    {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
                </header>

                {mobileMenuOpen && (
                    <nav className="no-print border-b border-slate-200 bg-slate-950 px-4 py-3 text-slate-200 lg:hidden">
                        <div className="flex flex-wrap gap-2">
                            {visibleItems.map((item) => {
                                const active = currentUrl.startsWith(item.matchPrefix);
                                return (
                                    <Link
                                        key={item.href}
                                        href={item.href}
                                        onClick={() => setMobileMenuOpen(false)}
                                        className={`flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium ${
                                            active ? 'bg-emerald-500 text-slate-950' : 'bg-white/8 text-slate-200'
                                        }`}
                                    >
                                        {item.icon}
                                        <span>{item.label}</span>
                                    </Link>
                                );
                            })}
                            <Link
                                href="/logout"
                                method="post"
                                as="button"
                                className="rounded-lg bg-rose-500/20 px-3 py-2 text-xs font-medium text-rose-200"
                            >
                                Sign out
                            </Link>
                        </div>
                    </nav>
                )}

                {toastMessage && dismissedToast !== toastMessage && (
                    <div
                        role="status"
                        className="no-print mx-4 mt-4 flex items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-900 shadow-xs sm:mx-6"
                    >
                        <span>{toastMessage}</span>
                        <button
                            type="button"
                            onClick={() => setDismissedToast(toastMessage)}
                            className="rounded-md px-2 py-0.5 text-xs text-emerald-700 hover:bg-emerald-100"
                        >
                            Dismiss
                        </button>
                    </div>
                )}

                <main className={fullBleed ? 'flex-1' : 'mx-auto w-full max-w-7xl flex-1 p-4 sm:p-6'}>{children}</main>
            </div>
        </div>
    );
}
