import { formatDateTime, formatMoney, paymentMethodLabel, toAmount } from '@/types/pos';
import type { Sale } from '@/types/pos';

interface ReceiptCardProps {
    sale: Sale;
    storeName?: string;
}

export default function ReceiptCard({ sale, storeName = 'EXLA POS' }: ReceiptCardProps) {
    const hasDiscount = toAmount(sale.discount_amount) > 0;
    const hasTax = toAmount(sale.tax_amount) > 0;

    return (
        <div className="print-receipt mx-auto max-w-sm rounded-xl border border-dashed border-slate-300 bg-slate-50/70 p-5 font-mono text-xs text-slate-800">
            <div className="border-b border-dashed border-slate-300 pb-3 text-center">
                <p className="text-base font-bold tracking-wider text-slate-900 uppercase">{storeName}</p>
                <p className="mt-0.5 text-[11px] text-slate-500">Official Sales Receipt</p>
                {sale.status === 'voided' && (
                    <span className="mt-2 inline-block rounded bg-rose-100 px-2 py-0.5 text-[11px] font-bold tracking-wider text-rose-700 uppercase">
                        VOIDED RECEIPT
                    </span>
                )}
            </div>

            <div className="space-y-1 border-b border-dashed border-slate-300 py-3 text-[11px]">
                <div className="flex justify-between gap-2">
                    <span className="text-slate-500">Receipt:</span>
                    <span className="font-semibold text-slate-900">{sale.receipt_number}</span>
                </div>
                <div className="flex justify-between gap-2">
                    <span className="text-slate-500">Date:</span>
                    <span>{formatDateTime(sale.created_at)}</span>
                </div>
                <div className="flex justify-between gap-2">
                    <span className="text-slate-500">Cashier:</span>
                    <span>{sale.user?.name ?? `#${sale.user_id}`}</span>
                </div>
                <div className="flex justify-between gap-2">
                    <span className="text-slate-500">Customer:</span>
                    <span>{sale.customer?.name ?? 'Walk-in Guest'}</span>
                </div>
            </div>

            <div className="space-y-2 border-b border-dashed border-slate-300 py-3">
                {(sale.items ?? []).map((item) => (
                    <div key={item.id} className="space-y-0.5">
                        <div className="flex justify-between gap-2 font-medium text-slate-900">
                            <span className="min-w-0 truncate">{item.product_name}</span>
                            <span className="shrink-0 tabular-nums">{formatMoney(item.line_total)}</span>
                        </div>
                        <div className="flex justify-between text-[11px] text-slate-500 tabular-nums">
                            <span>
                                {item.quantity} × {formatMoney(item.unit_price)}
                            </span>
                            <span>{item.product_sku}</span>
                        </div>
                    </div>
                ))}
            </div>

            <div className="space-y-1 border-b border-dashed border-slate-300 py-3 tabular-nums">
                <div className="flex justify-between">
                    <span className="text-slate-500">Subtotal</span>
                    <span>{formatMoney(sale.subtotal)}</span>
                </div>
                {hasDiscount && (
                    <div className="flex justify-between text-emerald-700">
                        <span>Discount</span>
                        <span>-{formatMoney(sale.discount_amount)}</span>
                    </div>
                )}
                {hasTax && (
                    <div className="flex justify-between">
                        <span className="text-slate-500">Tax ({sale.tax_rate}%)</span>
                        <span>{formatMoney(sale.tax_amount)}</span>
                    </div>
                )}
                <div className="flex justify-between pt-1 text-sm font-bold text-slate-900">
                    <span>TOTAL</span>
                    <span>{formatMoney(sale.total)}</span>
                </div>
            </div>

            <div className="space-y-1 pt-3 text-[11px] tabular-nums">
                <div className="flex justify-between">
                    <span className="text-slate-500">Payment ({paymentMethodLabel(sale.payment_method)})</span>
                    <span>{formatMoney(sale.paid_amount)}</span>
                </div>
                {sale.payment_method === 'cash' && (
                    <div className="flex justify-between font-semibold text-slate-900">
                        <span>Change Due</span>
                        <span>{formatMoney(sale.change_amount)}</span>
                    </div>
                )}
                {sale.notes && <p className="pt-2 text-slate-500 italic">Note: {sale.notes}</p>}
                {sale.status === 'voided' && sale.void_reason && (
                    <p className="pt-2 text-rose-600">Void reason: {sale.void_reason}</p>
                )}
            </div>

            <p className="mt-4 text-center text-[11px] text-slate-400">Thank you for shopping with us!</p>
        </div>
    );
}
