import { Head, Link } from '@inertiajs/react';
import AppLayout from '@/layouts/AppLayout';
import { formatDateTime, formatMoney, paymentMethodLabel, toAmount } from '@/types/pos';
import type { PaymentMethod, Product, Sale } from '@/types/pos';

interface DashboardStats {
    todayRevenue: string;
    todayOrders: number;
    todayProfit: string;
    avgTicket: string;
    totalRevenue: string;
    totalOrders: number;
    activeProducts: number;
    totalCustomers: number;
    lowStockCount: number;
}

interface DailyPoint {
    date: string;
    label: string;
    revenue: string;
    orders: number;
}

interface TopProduct {
    product_name: string;
    product_sku: string;
    units_sold: number;
    revenue: string;
}

interface PaymentSplit {
    method: PaymentMethod;
    orders: number;
    revenue: string;
}

interface DashboardProps {
    stats: DashboardStats;
    dailySeries: DailyPoint[];
    topProducts: TopProduct[];
    paymentSplits: PaymentSplit[];
    lowStockProducts: Product[];
    recentSales: Sale[];
}

export default function DashboardShow({
    stats,
    dailySeries,
    topProducts,
    paymentSplits,
    lowStockProducts,
    recentSales,
}: DashboardProps) {
    const maxDailyRevenue = Math.max(...dailySeries.map((point) => toAmount(point.revenue)), 1);
    const totalSplitRevenue = Math.max(
        paymentSplits.reduce((sum, item) => sum + toAmount(item.revenue), 0),
        1,
    );

    return (
        <>
            <Head title="Dashboard — EXLA POS" />
            <AppLayout
                title="Store Overview"
                subtitle="Live sales performance, inventory alerts, and register activity"
                actions={
                    <Link
                        href="/pos"
                        className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white shadow-xs transition hover:bg-emerald-500"
                    >
                        <span>+ New Sale (POS)</span>
                    </Link>
                }
            >
                <div className="space-y-6">
                    <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
                            <p className="text-xs font-medium text-slate-500">Today&apos;s Net Sales</p>
                            <p className="mt-2 text-2xl font-semibold tracking-tight text-slate-900 tabular-nums">
                                {formatMoney(stats.todayRevenue)}
                            </p>
                            <p className="mt-1.5 text-xs text-slate-500 tabular-nums">
                                Lifetime: {formatMoney(stats.totalRevenue)} ({stats.totalOrders} sales)
                            </p>
                        </div>

                        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
                            <p className="text-xs font-medium text-slate-500">Orders Today</p>
                            <p className="mt-2 text-2xl font-semibold tracking-tight text-slate-900 tabular-nums">
                                {stats.todayOrders}
                            </p>
                            <p className="mt-1.5 text-xs text-slate-500 tabular-nums">
                                Avg. ticket: {formatMoney(stats.avgTicket)}
                            </p>
                        </div>

                        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
                            <p className="text-xs font-medium text-slate-500">Gross Profit Today</p>
                            <p className="mt-2 text-2xl font-semibold tracking-tight text-emerald-700 tabular-nums">
                                {formatMoney(stats.todayProfit)}
                            </p>
                            <p className="mt-1.5 text-xs text-slate-500 tabular-nums">
                                {stats.totalCustomers} registered loyalty members
                            </p>
                        </div>

                        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
                            <p className="text-xs font-medium text-slate-500">Active Catalog</p>
                            <p className="mt-2 text-2xl font-semibold tracking-tight text-slate-900 tabular-nums">
                                {stats.activeProducts} <span className="text-sm font-normal text-slate-400">SKUs</span>
                            </p>
                            <p className="mt-1.5 text-xs tabular-nums">
                                {stats.lowStockCount > 0 ? (
                                    <Link
                                        href="/products?stock=low"
                                        className="font-medium text-amber-600 hover:underline"
                                    >
                                        {stats.lowStockCount} items need restocking →
                                    </Link>
                                ) : (
                                    <span className="text-emerald-600">All active items well stocked</span>
                                )}
                            </p>
                        </div>
                    </section>

                    <section className="grid gap-6 lg:grid-cols-12">
                        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs lg:col-span-8">
                            <div className="flex items-center justify-between gap-4">
                                <div>
                                    <h2 className="text-sm font-semibold text-slate-900">Last 7 Days Revenue</h2>
                                    <p className="text-xs text-slate-500">Completed register sales (UTC)</p>
                                </div>
                                <Link
                                    href="/transactions"
                                    className="text-xs font-medium text-slate-600 hover:text-slate-900"
                                >
                                    View all transactions →
                                </Link>
                            </div>

                            <div className="mt-6 grid h-48 grid-cols-7 items-end gap-3 pt-4">
                                {dailySeries.map((point) => {
                                    const amount = toAmount(point.revenue);
                                    const heightPercent = Math.max(
                                        Math.round((amount / maxDailyRevenue) * 100),
                                        amount > 0 ? 10 : 3,
                                    );
                                    return (
                                        <div
                                            key={point.date}
                                            className="flex h-full flex-col items-center justify-end gap-2"
                                        >
                                            <span className="text-[11px] font-medium text-slate-600 tabular-nums">
                                                {amount > 0 ? formatMoney(point.revenue) : '—'}
                                            </span>
                                            <div className="flex w-full flex-1 items-end rounded-xl bg-slate-100 p-1">
                                                <div
                                                    style={{ height: `${heightPercent}%` }}
                                                    className={`w-full rounded-lg transition-all ${
                                                        amount > 0 ? 'bg-slate-900' : 'bg-slate-200'
                                                    }`}
                                                    title={`${point.date}: ${formatMoney(point.revenue)} (${point.orders} orders)`}
                                                />
                                            </div>
                                            <div className="text-center">
                                                <p className="text-xs font-medium text-slate-700">{point.label}</p>
                                                <p className="text-[10px] text-slate-400 tabular-nums">
                                                    {point.orders} ord
                                                </p>
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        </div>

                        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs lg:col-span-4">
                            <h2 className="text-sm font-semibold text-slate-900">Payment Methods</h2>
                            <p className="text-xs text-slate-500">Share of completed revenue</p>

                            {paymentSplits.length === 0 ? (
                                <p className="mt-10 text-center text-xs text-slate-400">
                                    No completed sales recorded yet.
                                </p>
                            ) : (
                                <div className="mt-5 space-y-4">
                                    {paymentSplits.map((split) => {
                                        const share = Math.round((toAmount(split.revenue) / totalSplitRevenue) * 100);
                                        return (
                                            <div key={split.method} className="space-y-1.5">
                                                <div className="flex items-center justify-between text-xs">
                                                    <span className="font-medium text-slate-800">
                                                        {paymentMethodLabel(split.method)}{' '}
                                                        <span className="text-slate-400">({split.orders})</span>
                                                    </span>
                                                    <span className="font-semibold text-slate-900 tabular-nums">
                                                        {formatMoney(split.revenue)}
                                                    </span>
                                                </div>
                                                <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                                                    <div
                                                        style={{ width: `${Math.max(share, 4)}%` }}
                                                        className="h-full rounded-full bg-emerald-500"
                                                    />
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            )}
                        </div>
                    </section>

                    <section className="grid gap-6 lg:grid-cols-12">
                        <div className="rounded-2xl border border-slate-200 bg-white shadow-2xs lg:col-span-5">
                            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
                                <div>
                                    <h2 className="text-sm font-semibold text-slate-900">Top Selling Products</h2>
                                    <p className="text-xs text-slate-500">Ranked by units sold</p>
                                </div>
                                <Link
                                    href="/products"
                                    className="text-xs font-medium text-slate-600 hover:text-slate-900"
                                >
                                    Catalog →
                                </Link>
                            </div>
                            {topProducts.length === 0 ? (
                                <p className="p-6 text-center text-xs text-slate-400">
                                    Ring up a sale to see top sellers.
                                </p>
                            ) : (
                                <div className="divide-y divide-slate-100">
                                    {topProducts.map((item) => (
                                        <div
                                            key={item.product_sku}
                                            className="flex items-center justify-between gap-3 px-5 py-3.5"
                                        >
                                            <div className="min-w-0">
                                                <p className="truncate text-sm font-medium text-slate-900">
                                                    {item.product_name}
                                                </p>
                                                <p className="text-xs text-slate-400">{item.product_sku}</p>
                                            </div>
                                            <div className="text-right tabular-nums">
                                                <p className="text-sm font-semibold text-slate-900">
                                                    {formatMoney(item.revenue)}
                                                </p>
                                                <p className="text-xs text-slate-500">{item.units_sold} sold</p>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>

                        <div className="rounded-2xl border border-slate-200 bg-white shadow-2xs lg:col-span-7">
                            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
                                <div>
                                    <h2 className="text-sm font-semibold text-slate-900">Low Stock Watchlist</h2>
                                    <p className="text-xs text-slate-500">Items at or below reorder threshold</p>
                                </div>
                                <Link
                                    href="/products?stock=low"
                                    className="text-xs font-medium text-slate-600 hover:text-slate-900"
                                >
                                    Restock items →
                                </Link>
                            </div>
                            {lowStockProducts.length === 0 ? (
                                <p className="p-6 text-center text-xs text-emerald-600">
                                    Every active SKU is above its low-stock threshold.
                                </p>
                            ) : (
                                <div className="divide-y divide-slate-100">
                                    {lowStockProducts.map((product) => (
                                        <div
                                            key={product.id}
                                            className="flex items-center justify-between gap-3 px-5 py-3"
                                        >
                                            <div className="min-w-0">
                                                <p className="truncate text-sm font-medium text-slate-900">
                                                    {product.name}
                                                </p>
                                                <p className="text-xs text-slate-400">
                                                    {product.sku} • Reorder at ≤ {product.low_stock_threshold}{' '}
                                                    {product.unit}
                                                </p>
                                            </div>
                                            <span
                                                className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold tabular-nums ${
                                                    product.stock <= 0
                                                        ? 'bg-rose-100 text-rose-700'
                                                        : 'bg-amber-100 text-amber-800'
                                                }`}
                                            >
                                                {product.stock <= 0
                                                    ? 'Out of stock'
                                                    : `${product.stock} ${product.unit} left`}
                                            </span>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    </section>

                    <section className="rounded-2xl border border-slate-200 bg-white shadow-2xs">
                        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
                            <div>
                                <h2 className="text-sm font-semibold text-slate-900">Recent Transactions</h2>
                                <p className="text-xs text-slate-500">Latest receipts across all registers</p>
                            </div>
                            <Link
                                href="/transactions"
                                className="text-xs font-medium text-slate-600 hover:text-slate-900"
                            >
                                Full history →
                            </Link>
                        </div>

                        {recentSales.length === 0 ? (
                            <p className="p-8 text-center text-sm text-slate-400">No transactions yet.</p>
                        ) : (
                            <div className="overflow-x-auto">
                                <table className="w-full text-left text-sm">
                                    <thead className="border-b border-slate-100 bg-slate-50/70 text-xs font-medium text-slate-500">
                                        <tr>
                                            <th className="px-5 py-3">Receipt</th>
                                            <th className="px-5 py-3">Time</th>
                                            <th className="px-5 py-3">Cashier</th>
                                            <th className="px-5 py-3">Customer</th>
                                            <th className="px-5 py-3">Method</th>
                                            <th className="px-5 py-3">Status</th>
                                            <th className="px-5 py-3 text-right">Total</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-100">
                                        {recentSales.map((sale) => (
                                            <tr key={sale.id} className="hover:bg-slate-50/70">
                                                <td className="px-5 py-3 font-mono text-xs font-semibold text-slate-900">
                                                    <Link href={`/transactions/${sale.id}`} className="hover:underline">
                                                        {sale.receipt_number}
                                                    </Link>
                                                </td>
                                                <td className="px-5 py-3 text-xs text-slate-500">
                                                    {formatDateTime(sale.created_at)}
                                                </td>
                                                <td className="px-5 py-3 text-xs text-slate-700">
                                                    {sale.user?.name ?? '—'}
                                                </td>
                                                <td className="px-5 py-3 text-xs text-slate-700">
                                                    {sale.customer?.name ?? 'Walk-in'}
                                                </td>
                                                <td className="px-5 py-3 text-xs text-slate-600">
                                                    {paymentMethodLabel(sale.payment_method)}
                                                </td>
                                                <td className="px-5 py-3">
                                                    <span
                                                        className={`inline-flex rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                                                            sale.status === 'completed'
                                                                ? 'bg-emerald-100 text-emerald-800'
                                                                : 'bg-rose-100 text-rose-700'
                                                        }`}
                                                    >
                                                        {sale.status}
                                                    </span>
                                                </td>
                                                <td className="px-5 py-3 text-right font-semibold text-slate-900 tabular-nums">
                                                    {formatMoney(sale.total)}
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        )}
                    </section>
                </div>
            </AppLayout>
        </>
    );
}
