import { Form, Head, Link, router, usePage } from '@inertiajs/react';
import { useState } from 'react';
import type { FormEvent } from 'react';
import Modal from '@/components/Modal';
import Pagination from '@/components/Pagination';
import ReceiptCard from '@/components/ReceiptCard';
import AppLayout from '@/layouts/AppLayout';
import { formatDateTime, formatMoney, paymentMethodLabel } from '@/types/pos';
import type { Paginator, Sale, SharedProps } from '@/types/pos';

interface TransactionFilters {
    search: string;
    status: string;
    payment_method: string;
    date_from: string;
    date_to: string;
}

interface TransactionStats {
    completedCount: number;
    voidedCount: number;
    netRevenue: string;
    todayRevenue: string;
}

interface TransactionsIndexProps {
    sales: Paginator<Sale>;
    filters: TransactionFilters;
    stats: TransactionStats;
}

export default function TransactionsIndex({ sales, filters, stats }: TransactionsIndexProps) {
    const { auth } = usePage<SharedProps>().props;
    const canVoid = auth?.user?.canManageCatalog ?? false;

    const [search, setSearch] = useState(filters.search ?? '');
    const [status, setStatus] = useState(filters.status ?? '');
    const [paymentMethod, setPaymentMethod] = useState(filters.payment_method ?? '');
    const [dateFrom, setDateFrom] = useState(filters.date_from ?? '');
    const [dateTo, setDateTo] = useState(filters.date_to ?? '');

    const [previewSale, setPreviewSale] = useState<Sale | null>(null);
    const [voidTarget, setVoidTarget] = useState<Sale | null>(null);

    function applyFilters(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        router.get(
            '/transactions',
            {
                search: search || undefined,
                status: status || undefined,
                payment_method: paymentMethod || undefined,
                date_from: dateFrom || undefined,
                date_to: dateTo || undefined,
            },
            { preserveState: true },
        );
    }

    function resetFilters() {
        setSearch('');
        setStatus('');
        setPaymentMethod('');
        setDateFrom('');
        setDateTo('');
        router.get('/transactions');
    }

    return (
        <>
            <Head title="Transactions — EXLA POS" />
            <AppLayout
                title="Sales & Transactions"
                subtitle="Audit receipts, filter by payment channel, print duplicates, or void orders"
                actions={
                    <Link
                        href="/pos"
                        className="rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white shadow-2xs hover:bg-emerald-500"
                    >
                        + Open Register
                    </Link>
                }
            >
                <div className="space-y-6">
                    <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
                            <p className="text-xs font-medium text-slate-500">Net Completed Revenue</p>
                            <p className="mt-2 text-2xl font-semibold text-slate-900 tabular-nums">
                                {formatMoney(stats.netRevenue)}
                            </p>
                        </div>
                        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
                            <p className="text-xs font-medium text-slate-500">Today&apos;s Revenue</p>
                            <p className="mt-2 text-2xl font-semibold text-emerald-700 tabular-nums">
                                {formatMoney(stats.todayRevenue)}
                            </p>
                        </div>
                        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
                            <p className="text-xs font-medium text-slate-500">Completed Orders</p>
                            <p className="mt-2 text-2xl font-semibold text-slate-900 tabular-nums">
                                {stats.completedCount}
                            </p>
                        </div>
                        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
                            <p className="text-xs font-medium text-slate-500">Voided Orders</p>
                            <p className="mt-2 text-2xl font-semibold text-rose-600 tabular-nums">
                                {stats.voidedCount}
                            </p>
                        </div>
                    </section>

                    <form
                        onSubmit={applyFilters}
                        className="grid gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs sm:grid-cols-2 lg:grid-cols-6"
                    >
                        <input
                            type="search"
                            value={search}
                            onChange={(event) => setSearch(event.target.value)}
                            placeholder="Receipt # (POS-...)"
                            aria-label="Receipt number"
                            className="rounded-xl border border-slate-300 px-3 py-2 text-xs text-slate-900 lg:col-span-2"
                        />
                        <select
                            value={status}
                            onChange={(event) => setStatus(event.target.value)}
                            aria-label="Status"
                            className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-slate-800"
                        >
                            <option value="">All Statuses</option>
                            <option value="completed">Completed</option>
                            <option value="voided">Voided</option>
                        </select>
                        <select
                            value={paymentMethod}
                            onChange={(event) => setPaymentMethod(event.target.value)}
                            aria-label="Payment method"
                            className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-slate-800"
                        >
                            <option value="">All Payment Methods</option>
                            <option value="cash">Cash</option>
                            <option value="card">Card</option>
                            <option value="qris">QRIS</option>
                            <option value="transfer">Bank Transfer</option>
                        </select>
                        <div className="flex items-center gap-2 lg:col-span-2">
                            <input
                                type="date"
                                value={dateFrom}
                                onChange={(event) => setDateFrom(event.target.value)}
                                aria-label="From date"
                                className="min-w-0 flex-1 rounded-xl border border-slate-300 px-2.5 py-2 text-xs"
                            />
                            <input
                                type="date"
                                value={dateTo}
                                onChange={(event) => setDateTo(event.target.value)}
                                aria-label="To date"
                                className="min-w-0 flex-1 rounded-xl border border-slate-300 px-2.5 py-2 text-xs"
                            />
                            <button
                                type="submit"
                                className="rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-800"
                            >
                                Filter
                            </button>
                            {(search || status || paymentMethod || dateFrom || dateTo) && (
                                <button
                                    type="button"
                                    onClick={resetFilters}
                                    className="rounded-xl border border-slate-200 px-2.5 py-2 text-xs text-slate-600 hover:bg-slate-50"
                                >
                                    Reset
                                </button>
                            )}
                        </div>
                    </form>

                    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xs">
                        {sales.data.length === 0 ? (
                            <div className="p-12 text-center">
                                <p className="text-sm font-medium text-slate-700">No transactions match your filter</p>
                                <p className="mt-1 text-xs text-slate-400">
                                    Completed sales from the POS terminal appear here automatically.
                                </p>
                            </div>
                        ) : (
                            <div className="overflow-x-auto">
                                <table className="w-full text-left text-sm">
                                    <thead className="border-b border-slate-200 bg-slate-50/80 text-xs font-medium text-slate-500">
                                        <tr>
                                            <th className="px-5 py-3.5">Receipt</th>
                                            <th className="px-5 py-3.5">Date & Time</th>
                                            <th className="px-5 py-3.5">Cashier</th>
                                            <th className="px-5 py-3.5">Customer</th>
                                            <th className="px-5 py-3.5">Items</th>
                                            <th className="px-5 py-3.5">Payment</th>
                                            <th className="px-5 py-3.5">Status</th>
                                            <th className="px-5 py-3.5 text-right">Total</th>
                                            <th className="px-5 py-3.5 text-right">Actions</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-100">
                                        {sales.data.map((sale) => (
                                            <tr key={sale.id} className="hover:bg-slate-50/70">
                                                <td className="px-5 py-3.5 font-mono text-xs font-semibold text-slate-900">
                                                    <Link href={`/transactions/${sale.id}`} className="hover:underline">
                                                        {sale.receipt_number}
                                                    </Link>
                                                </td>
                                                <td className="px-5 py-3.5 text-xs text-slate-500">
                                                    {formatDateTime(sale.created_at)}
                                                </td>
                                                <td className="px-5 py-3.5 text-xs text-slate-700">
                                                    {sale.user?.name ?? '—'}
                                                </td>
                                                <td className="px-5 py-3.5 text-xs text-slate-700">
                                                    {sale.customer?.name ?? 'Walk-in'}
                                                </td>
                                                <td className="px-5 py-3.5 text-xs text-slate-600 tabular-nums">
                                                    {sale.items?.reduce((sum, i) => sum + i.quantity, 0) ?? 0}
                                                </td>
                                                <td className="px-5 py-3.5 text-xs text-slate-700">
                                                    {paymentMethodLabel(sale.payment_method)}
                                                </td>
                                                <td className="px-5 py-3.5">
                                                    <span
                                                        className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                                                            sale.status === 'completed'
                                                                ? 'bg-emerald-100 text-emerald-800'
                                                                : 'bg-rose-100 text-rose-700'
                                                        }`}
                                                    >
                                                        {sale.status}
                                                    </span>
                                                </td>
                                                <td
                                                    className={`px-5 py-3.5 text-right font-semibold tabular-nums ${
                                                        sale.status === 'voided'
                                                            ? 'text-slate-400 line-through'
                                                            : 'text-slate-900'
                                                    }`}
                                                >
                                                    {formatMoney(sale.total)}
                                                </td>
                                                <td className="px-5 py-3.5 text-right">
                                                    <div className="inline-flex items-center gap-1.5">
                                                        <button
                                                            type="button"
                                                            onClick={() => setPreviewSale(sale)}
                                                            className="rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100"
                                                        >
                                                            Receipt
                                                        </button>
                                                        <Link
                                                            href={`/transactions/${sale.id}`}
                                                            className="rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100"
                                                        >
                                                            Details
                                                        </Link>
                                                        {canVoid && sale.status === 'completed' && (
                                                            <button
                                                                type="button"
                                                                onClick={() => setVoidTarget(sale)}
                                                                className="rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1 text-xs font-medium text-rose-700 hover:bg-rose-100"
                                                            >
                                                                Void
                                                            </button>
                                                        )}
                                                    </div>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        )}
                        <Pagination paginator={sales} />
                    </div>
                </div>

                <Modal
                    open={previewSale !== null}
                    onClose={() => setPreviewSale(null)}
                    title={previewSale ? `Receipt ${previewSale.receipt_number}` : 'Receipt'}
                >
                    {previewSale && (
                        <div className="space-y-4">
                            <ReceiptCard sale={previewSale} />
                            <div className="no-print flex justify-end gap-2">
                                <button
                                    type="button"
                                    onClick={() => window.print()}
                                    className="rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800"
                                >
                                    Print Receipt
                                </button>
                            </div>
                        </div>
                    )}
                </Modal>

                <Modal
                    open={voidTarget !== null}
                    onClose={() => setVoidTarget(null)}
                    title="Void Transaction"
                    subtitle={
                        voidTarget
                            ? `Void ${voidTarget.receipt_number} (${formatMoney(voidTarget.total)}) and restore stock to inventory`
                            : undefined
                    }
                >
                    {voidTarget && (
                        <Form
                            action={`/transactions/${voidTarget.id}/void`}
                            method="post"
                            onSuccess={() => setVoidTarget(null)}
                            className="space-y-4"
                        >
                            {({ errors, processing }) => (
                                <>
                                    <div>
                                        <label
                                            htmlFor="void-reason"
                                            className="block text-xs font-medium text-slate-700"
                                        >
                                            Reason for voiding *
                                        </label>
                                        <input
                                            id="void-reason"
                                            name="reason"
                                            required
                                            placeholder="e.g. Customer returned items / duplicate ring-up"
                                            className="mt-1.5 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                                        />
                                        {errors.reason && <p className="mt-1 text-xs text-rose-600">{errors.reason}</p>}
                                    </div>
                                    <div className="flex justify-end gap-2">
                                        <button
                                            type="button"
                                            autoFocus
                                            onClick={() => setVoidTarget(null)}
                                            className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                                        >
                                            Cancel
                                        </button>
                                        <button
                                            type="submit"
                                            disabled={processing}
                                            className="rounded-xl bg-rose-600 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-500 disabled:opacity-50"
                                        >
                                            {processing ? 'Voiding...' : 'Confirm Void & Restore Stock'}
                                        </button>
                                    </div>
                                </>
                            )}
                        </Form>
                    )}
                </Modal>
            </AppLayout>
        </>
    );
}
