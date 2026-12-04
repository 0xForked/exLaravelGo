import { Head, useForm } from '@inertiajs/react';
import type { FormEvent } from 'react';

interface LoginProps {
    showDemoAccounts: boolean;
}

const demoAccounts = [
    { label: 'Admin', email: 'admin@exla.pos', password: 'password123', badge: 'Full access' },
    { label: 'Manager', email: 'manager@exla.pos', password: 'password123', badge: 'Catalog & voids' },
    { label: 'Cashier', email: 'cashier@exla.pos', password: 'password123', badge: 'POS register' },
];

export default function Login({ showDemoAccounts }: LoginProps) {
    const { data, setData, post, processing, errors } = useForm({
        email: '',
        password: '',
        remember: true,
    });

    function handleSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        post('/login');
    }

    return (
        <>
            <Head title="Sign in — EXLA POS" />
            <div className="grid min-h-screen bg-slate-950 lg:grid-cols-12">
                <div className="hidden flex-col justify-between border-r border-white/10 bg-linear-to-br from-slate-950 via-slate-900 to-emerald-950/50 p-12 text-white lg:col-span-6 lg:flex">
                    <div className="flex items-center gap-3">
                        <div className="flex size-10 items-center justify-center rounded-xl bg-emerald-500 text-base font-bold text-slate-950">
                            EX
                        </div>
                        <div>
                            <p className="font-semibold tracking-tight">EXLA Point of Sale</p>
                            <p className="text-xs text-slate-400">Powered by Laravel for Go</p>
                        </div>
                    </div>

                    <div className="max-w-md space-y-6">
                        <span className="inline-flex items-center gap-2 rounded-full border border-emerald-400/25 bg-emerald-400/10 px-3 py-1 text-xs font-medium text-emerald-300">
                            Fast Checkout • Real-Time Stock • Audit Ledger
                        </span>
                        <h1 className="text-4xl leading-tight font-semibold tracking-tight text-white">
                            Run your counter, catalog, and daily reconciliation in one place.
                        </h1>
                        <p className="text-sm leading-relaxed text-slate-300">
                            Built for speed at the register with barcode lookup, instant change calculation, customer
                            loyalty tracking, and atomic inventory locking.
                        </p>
                    </div>

                    <div className="grid grid-cols-3 gap-4 border-t border-white/10 pt-6 text-xs text-slate-400">
                        <div>
                            <p className="font-semibold text-white">Sub-millisecond</p>
                            <p className="mt-0.5">Single Go binary backend</p>
                        </div>
                        <div>
                            <p className="font-semibold text-white">Exact Decimals</p>
                            <p className="mt-0.5">Zero float rounding errors</p>
                        </div>
                        <div>
                            <p className="font-semibold text-white">Role Guarded</p>
                            <p className="mt-0.5">Admin, Manager & Cashier</p>
                        </div>
                    </div>
                </div>

                <div className="flex items-center justify-center bg-slate-50 px-6 py-12 lg:col-span-6">
                    <div className="w-full max-w-md space-y-6">
                        <div>
                            <div className="mb-4 flex size-10 items-center justify-center rounded-xl bg-emerald-500 font-bold text-slate-950 lg:hidden">
                                EX
                            </div>
                            <h2 className="text-2xl font-semibold tracking-tight text-slate-900">
                                Sign in to Terminal
                            </h2>
                            <p className="mt-1 text-sm text-slate-500">
                                Enter your staff credentials to open the register or back-office.
                            </p>
                        </div>

                        <form
                            onSubmit={handleSubmit}
                            className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs"
                        >
                            <div>
                                <label htmlFor="email" className="block text-xs font-medium text-slate-700">
                                    Email address
                                </label>
                                <input
                                    id="email"
                                    type="email"
                                    autoComplete="email"
                                    autoFocus
                                    required
                                    value={data.email}
                                    onChange={(event) => setData('email', event.target.value)}
                                    placeholder="cashier@exla.pos"
                                    className="mt-1.5 block w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none"
                                />
                                {errors.email && <p className="mt-1.5 text-xs text-rose-600">{errors.email}</p>}
                            </div>

                            <div>
                                <label htmlFor="password" className="block text-xs font-medium text-slate-700">
                                    Password
                                </label>
                                <input
                                    id="password"
                                    type="password"
                                    autoComplete="current-password"
                                    required
                                    value={data.password}
                                    onChange={(event) => setData('password', event.target.value)}
                                    placeholder="••••••••"
                                    className="mt-1.5 block w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none"
                                />
                                {errors.password && <p className="mt-1.5 text-xs text-rose-600">{errors.password}</p>}
                            </div>

                            <label className="flex items-center gap-2.5 text-xs text-slate-600">
                                <input
                                    type="checkbox"
                                    checked={data.remember}
                                    onChange={(event) => setData('remember', event.target.checked)}
                                    className="size-4 rounded border-slate-300 text-slate-900 focus:ring-slate-900"
                                />
                                Keep this terminal signed in
                            </label>

                            <button
                                type="submit"
                                disabled={processing}
                                className="w-full rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-slate-800 disabled:opacity-60"
                            >
                                {processing ? 'Signing in...' : 'Open Register'}
                            </button>
                        </form>

                        {showDemoAccounts && (
                            <div className="rounded-2xl border border-slate-200 bg-white p-4">
                                <p className="text-xs font-semibold tracking-wide text-slate-500 uppercase">
                                    Quick-fill Demo Staff Accounts
                                </p>
                                <div className="mt-3 grid grid-cols-3 gap-2">
                                    {demoAccounts.map((acct) => (
                                        <button
                                            key={acct.email}
                                            type="button"
                                            onClick={() => {
                                                setData({
                                                    email: acct.email,
                                                    password: acct.password,
                                                    remember: data.remember,
                                                });
                                            }}
                                            className="rounded-xl border border-slate-200 p-2.5 text-left transition hover:border-emerald-500 hover:bg-emerald-50/50"
                                        >
                                            <p className="text-xs font-semibold text-slate-900">{acct.label}</p>
                                            <p className="mt-0.5 truncate text-[11px] text-slate-500">{acct.badge}</p>
                                        </button>
                                    ))}
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </>
    );
}
