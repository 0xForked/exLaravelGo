import { Form, Head, Link, usePage } from '@inertiajs/react';
import { useState } from 'react';
import Modal from '@/components/Modal';
import ReceiptCard from '@/components/ReceiptCard';
import AppLayout from '@/layouts/AppLayout';
import { formatDateTime, formatMoney, paymentMethodLabel, toAmount } from '@/types/pos';
import type { Sale, SharedProps } from '@/types/pos';

interface TransactionShowProps {
    sale: Sale;
}

export default function TransactionShow({ sale }: TransactionShowProps) {
    const { auth } = usePage<SharedProps>().props;
    const canManage = auth?.user?.canManageCatalog ?? false;
    const [voidOpen, setVoidOpen] = useState(false);

    const grossProfit = (sale.items ?? []).reduce((sum, item) => {
        return sum + (toAmount(item.unit_price) - toAmount(item.unit_cost)) * item.quantity;
    }, 0);

    return (
        <>
            <Head title={`${sale.receipt_number} — EXLA POS`} />
            <AppLayout
                title={`Transaction ${sale.receipt_number}`}
                subtitle={`Recorded ${formatDateTime(sale.created_at)}`}
                actions={
                    <div className="flex flex-wrap items-center gap-2">
                        <Link
                            href="/transactions"
                            className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                        >
                            ← Back to Transactions
                        </Link>
                        <button
                            type="button"
                            onClick={() => window.print()}
                            className="rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800"
                        >
                            Print Receipt
                        </button>
                        {canManage && sale.status === 'completed' && (
                            <button
                                type="button"
                                onClick={() => setVoidOpen(true)}
                                className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-100"
                            >
                                Void Sale
                            </button>
                        )}
                    </div>
                }
            >
                <div className="grid gap-6 lg:grid-cols-12">
                    <div className="space-y-6 lg:col-span-8">
                        {sale.status === 'voided' && (
                            <div className="rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">
                                <p className="font-semibold">Transaction Voided</p>
                                <p className="mt-0.5 text-xs">
                                    Voided on {formatDateTime(sale.voided_at)}
                                    {sale.voided_by ? ` by ${sale.voided_by.name}` : ''}.
                                    {sale.void_reason ? ` Reason: "${sale.void_reason}"` : ''}
                                </p>
                            </div>
                        )}

                        <div className="grid gap-4 sm:grid-cols-3">
                            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs">
                                <p className="text-xs text-slate-500">Order Total</p>
                                <p className="mt-1 text-xl font-bold text-slate-900 tabular-nums">
                                    {formatMoney(sale.total)}
                                </p>
                                <p className="mt-1 text-xs text-slate-500">
                                    Paid via {paymentMethodLabel(sale.payment_method)}
                                </p>
                            </div>
                            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs">
                                <p className="text-xs text-slate-500">Cashier & Customer</p>
                                <p className="mt-1 text-sm font-semibold text-slate-900">
                                    {sale.user?.name ?? `#${sale.user_id}`}
                                </p>
                                <p className="mt-1 text-xs text-slate-500">
                                    Customer: {sale.customer?.name ?? 'Walk-in Guest'}
                                </p>
                            </div>
                            {canManage && (
                                <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs">
                                    <p className="text-xs text-slate-500">Estimated Margin</p>
                                    <p className="mt-1 text-xl font-bold text-emerald-700 tabular-nums">
                                        {sale.status === 'voided' ? formatMoney(0) : formatMoney(grossProfit)}
                                    </p>
                                    <p className="mt-1 text-xs text-slate-500">Before order-level discount</p>
                                </div>
                            )}
                        </div>

                        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xs">
                            <div className="border-b border-slate-100 px-5 py-4">
                                <h2 className="text-sm font-semibold text-slate-900">Line Items</h2>
                            </div>
                            <div className="overflow-x-auto">
                                <table className="w-full text-left text-sm">
                                    <thead className="border-b border-slate-100 bg-slate-50/80 text-xs font-medium text-slate-500">
                                        <tr>
                                            <th className="px-5 py-3">Item</th>
                                            <th className="px-5 py-3">SKU</th>
                                            <th className="px-5 py-3 text-right">Unit Price</th>
                                            {canManage && <th className="px-5 py-3 text-right">Unit Cost</th>}
                                            <th className="px-5 py-3 text-right">Qty</th>
                                            <th className="px-5 py-3 text-right">Line Total</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-100 tabular-nums">
                                        {(sale.items ?? []).map((item) => (
                                            <tr key={item.id}>
                                                <td className="px-5 py-3 font-medium text-slate-900">
                                                    {item.product_name}
                                                </td>
                                                <td className="px-5 py-3 font-mono text-xs text-slate-500">
                                                    {item.product_sku}
                                                </td>
                                                <td className="px-5 py-3 text-right text-slate-700">
                                                    {formatMoney(item.unit_price)}
                                                </td>
                                                {canManage && (
                                                    <td className="px-5 py-3 text-right text-slate-400">
                                                        {formatMoney(item.unit_cost)}
                                                    </td>
                                                )}
                                                <td className="px-5 py-3 text-right text-slate-700">{item.quantity}</td>
                                                <td className="px-5 py-3 text-right font-semibold text-slate-900">
                                                    {formatMoney(item.line_total)}
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    </div>

                    <div className="lg:col-span-4">
                        <ReceiptCard sale={sale} />
                    </div>
                </div>

                <Modal
                    open={voidOpen}
                    onClose={() => setVoidOpen(false)}
                    title="Void Transaction"
                    subtitle={`Void ${sale.receipt_number} and return items to stock`}
                >
                    <Form
                        action={`/transactions/${sale.id}/void`}
                        method="post"
                        onSuccess={() => setVoidOpen(false)}
                        className="space-y-4"
                    >
                        {({ errors, processing }) => (
                            <>
                                <div>
                                    <label
                                        htmlFor="show-void-reason"
                                        className="block text-xs font-medium text-slate-700"
                                    >
                                        Reason *
                                    </label>
                                    <input
                                        id="show-void-reason"
                                        name="reason"
                                        required
                                        placeholder="Customer refund / cashier correction"
                                        className="mt-1.5 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                                    />
                                    {errors.reason && <p className="mt-1 text-xs text-rose-600">{errors.reason}</p>}
                                </div>
                                <div className="flex justify-end gap-2">
                                    <button
                                        type="button"
                                        autoFocus
                                        onClick={() => setVoidOpen(false)}
                                        className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700"
                                    >
                                        Cancel
                                    </button>
                                    <button
                                        type="submit"
                                        disabled={processing}
                                        className="rounded-xl bg-rose-600 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-500 disabled:opacity-50"
                                    >
                                        {processing ? 'Voiding...' : 'Confirm Void'}
                                    </button>
                                </div>
                            </>
                        )}
                    </Form>
                </Modal>
            </AppLayout>
        </>
    );
}
