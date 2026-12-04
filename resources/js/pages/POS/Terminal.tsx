import { Form, Head, router } from '@inertiajs/react';
import { useEffect, useMemo, useState } from 'react';
import type { KeyboardEvent } from 'react';
import Modal from '@/components/Modal';
import ReceiptCard from '@/components/ReceiptCard';
import AppLayout from '@/layouts/AppLayout';
import { formatMoney, paymentMethodLabel, toAmount } from '@/types/pos';
import type { Category, Customer, PaymentMethod, Product, Sale } from '@/types/pos';

interface TerminalProps {
    categories: Category[];
    products: Product[];
    customers: Customer[];
    defaultTaxRate: string;
    recentReceipt: Sale | null;
    errors?: Record<string, string>;
}

interface CartEntry {
    product: Product;
    quantity: number;
}

const paymentMethods: PaymentMethod[] = ['cash', 'card', 'qris', 'transfer'];

export default function Terminal({
    categories,
    products,
    customers,
    defaultTaxRate,
    recentReceipt,
    errors = {},
}: TerminalProps) {
    const [search, setSearch] = useState('');
    const [selectedCategory, setSelectedCategory] = useState<number | null>(null);
    const [cart, setCart] = useState<CartEntry[]>([]);
    const [customerId, setCustomerId] = useState<string>('');
    const [discountInput, setDiscountInput] = useState<string>('0');
    const [taxRateInput, setTaxRateInput] = useState<string>(defaultTaxRate);
    const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('cash');
    const [cashTendered, setCashTendered] = useState<string>('');
    const [notes, setNotes] = useState<string>('');
    const [submitting, setSubmitting] = useState(false);
    const [scanHint, setScanHint] = useState<string | null>(null);

    const [receiptModalSale, setReceiptModalSale] = useState<Sale | null>(recentReceipt);
    const [newCustomerOpen, setNewCustomerOpen] = useState(false);

    useEffect(() => {
        if (recentReceipt) {
            setReceiptModalSale(recentReceipt);
        }
    }, [recentReceipt]);

    const filteredProducts = useMemo(() => {
        const q = search.trim().toLowerCase();
        return products.filter((product) => {
            if (selectedCategory !== null && product.category_id !== selectedCategory) {
                return false;
            }
            if (!q) {
                return true;
            }
            return (
                product.name.toLowerCase().includes(q) ||
                product.sku.toLowerCase().includes(q) ||
                (product.barcode?.toLowerCase().includes(q) ?? false)
            );
        });
    }, [products, search, selectedCategory]);

    function addToCart(product: Product) {
        if (product.stock <= 0) {
            return;
        }
        setScanHint(null);
        setCart((prev) => {
            const existing = prev.find((entry) => entry.product.id === product.id);
            if (existing) {
                if (existing.quantity >= product.stock) {
                    setScanHint(`Maximum available stock (${product.stock}) reached for ${product.name}.`);
                    return prev;
                }
                return prev.map((entry) =>
                    entry.product.id === product.id ? { ...entry, quantity: entry.quantity + 1 } : entry,
                );
            }
            return [...prev, { product, quantity: 1 }];
        });
    }

    function updateQuantity(productId: number, nextQty: number) {
        setCart((prev) => {
            if (nextQty <= 0) {
                return prev.filter((entry) => entry.product.id !== productId);
            }
            return prev.map((entry) => {
                if (entry.product.id !== productId) {
                    return entry;
                }
                const clamped = Math.min(nextQty, entry.product.stock);
                return { ...entry, quantity: clamped };
            });
        });
    }

    function handleSearchKeyDown(event: KeyboardEvent<HTMLInputElement>) {
        if (event.key !== 'Enter') {
            return;
        }
        const code = search.trim().toLowerCase();
        if (!code) {
            return;
        }
        const exact = products.find(
            (p) => p.sku.toLowerCase() === code || (p.barcode !== null && p.barcode.toLowerCase() === code),
        );
        if (exact) {
            event.preventDefault();
            if (exact.stock <= 0) {
                setScanHint(`${exact.name} is out of stock.`);
                return;
            }
            addToCart(exact);
            setSearch('');
        }
    }

    const subtotalCents = useMemo(
        () =>
            cart.reduce((sum, entry) => {
                const unitCents = Math.round(toAmount(entry.product.price) * 100);
                return sum + unitCents * entry.quantity;
            }, 0),
        [cart],
    );

    const discountCents = Math.min(Math.max(Math.round(toAmount(discountInput) * 100), 0), subtotalCents);
    const taxableCents = Math.max(subtotalCents - discountCents, 0);
    const taxRate = Math.min(Math.max(toAmount(taxRateInput), 0), 100);
    const taxCents = Math.round((taxableCents * taxRate) / 100);
    const totalCents = taxableCents + taxCents;

    const totalDollars = totalCents / 100;
    const tenderedCents =
        paymentMethod === 'cash'
            ? cashTendered.trim() === ''
                ? totalCents
                : Math.round(toAmount(cashTendered) * 100)
            : totalCents;
    const changeCents = paymentMethod === 'cash' ? tenderedCents - totalCents : 0;
    const canSubmit = cart.length > 0 && !submitting && (paymentMethod !== 'cash' || tenderedCents >= totalCents);

    function clearRegister() {
        setCart([]);
        setCustomerId('');
        setDiscountInput('0');
        setCashTendered('');
        setNotes('');
        setScanHint(null);
    }

    function handleCompleteSale() {
        if (!canSubmit) {
            return;
        }

        setSubmitting(true);
        router.post(
            '/sales',
            {
                customer_id: customerId ? Number(customerId) : null,
                items: cart.map((entry) => ({
                    product_id: entry.product.id,
                    quantity: entry.quantity,
                })),
                discount_amount: (discountCents / 100).toFixed(2),
                tax_rate: taxRate.toFixed(2),
                payment_method: paymentMethod,
                paid_amount: (tenderedCents / 100).toFixed(2),
                notes: notes.trim() || null,
            },
            {
                preserveScroll: true,
                onSuccess: () => {
                    clearRegister();
                },
                onFinish: () => {
                    setSubmitting(false);
                },
            },
        );
    }

    const totalItemsCount = cart.reduce((sum, entry) => sum + entry.quantity, 0);

    return (
        <>
            <Head title="POS Register — EXLA POS" />
            <AppLayout
                title="Point of Sale Register"
                subtitle="Tap products or scan a SKU/barcode and press Enter to add to cart"
                fullBleed
                actions={
                    <button
                        type="button"
                        onClick={() => setNewCustomerOpen(true)}
                        className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
                    >
                        + Quick Customer
                    </button>
                }
            >
                <div className="grid min-h-[calc(100vh-4.25rem)] lg:grid-cols-12">
                    <section className="flex flex-col gap-4 p-4 sm:p-6 lg:col-span-7 xl:col-span-8">
                        <div className="flex flex-wrap items-center gap-3">
                            <div className="relative min-w-60 flex-1">
                                <input
                                    type="search"
                                    value={search}
                                    onChange={(event) => setSearch(event.target.value)}
                                    onKeyDown={handleSearchKeyDown}
                                    placeholder="Search product name, SKU, or scan barcode + Enter..."
                                    aria-label="Search catalog or scan barcode"
                                    className="w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm text-slate-900 shadow-2xs placeholder:text-slate-400 focus:border-slate-900 focus:outline-none"
                                />
                            </div>
                        </div>

                        {scanHint && (
                            <div className="rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2 text-xs font-medium text-amber-800">
                                {scanHint}
                            </div>
                        )}

                        <div className="flex flex-wrap gap-2">
                            <button
                                type="button"
                                onClick={() => setSelectedCategory(null)}
                                className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                                    selectedCategory === null
                                        ? 'bg-slate-900 text-white shadow-2xs'
                                        : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-100'
                                }`}
                            >
                                All Items ({products.length})
                            </button>
                            {categories.map((cat) => {
                                const active = selectedCategory === cat.id;
                                return (
                                    <button
                                        key={cat.id}
                                        type="button"
                                        onClick={() => setSelectedCategory(active ? null : cat.id)}
                                        className={`inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                                            active
                                                ? 'bg-slate-900 text-white shadow-2xs'
                                                : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
                                        }`}
                                    >
                                        <span className="size-2 rounded-full" style={{ backgroundColor: cat.color }} />
                                        <span>{cat.name}</span>
                                    </button>
                                );
                            })}
                        </div>

                        {filteredProducts.length === 0 ? (
                            <div className="flex flex-1 items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
                                <div>
                                    <p className="text-sm font-medium text-slate-700">No matching products found</p>
                                    <p className="mt-1 text-xs text-slate-400">
                                        Try clearing the category filter or search term.
                                    </p>
                                </div>
                            </div>
                        ) : (
                            <div className="grid grid-cols-[repeat(auto-fill,minmax(175px,1fr))] gap-3">
                                {filteredProducts.map((product) => {
                                    const outOfStock = product.stock <= 0;
                                    const lowStock = !outOfStock && product.stock <= product.low_stock_threshold;
                                    const inCart = cart.find((item) => item.product.id === product.id)?.quantity ?? 0;

                                    return (
                                        <button
                                            key={product.id}
                                            type="button"
                                            disabled={outOfStock}
                                            onClick={() => addToCart(product)}
                                            className={`group relative flex flex-col justify-between rounded-2xl border p-3.5 text-left transition ${
                                                outOfStock
                                                    ? 'cursor-not-allowed border-slate-200 bg-slate-100/70 opacity-60'
                                                    : inCart > 0
                                                      ? 'border-emerald-500 bg-emerald-50/30 shadow-xs ring-1 ring-emerald-500/40'
                                                      : 'border-slate-200 bg-white shadow-2xs hover:border-slate-400 hover:shadow-xs'
                                            }`}
                                        >
                                            <div>
                                                <div className="flex items-center justify-between gap-2">
                                                    <span className="truncate font-mono text-[11px] font-medium text-slate-400">
                                                        {product.sku}
                                                    </span>
                                                    {inCart > 0 && (
                                                        <span className="rounded-full bg-emerald-600 px-2 py-0.5 text-[11px] font-bold text-white tabular-nums">
                                                            ×{inCart}
                                                        </span>
                                                    )}
                                                </div>
                                                <p className="mt-1.5 line-clamp-2 text-sm font-semibold text-slate-900">
                                                    {product.name}
                                                </p>
                                                {product.category && (
                                                    <span className="mt-1 inline-flex items-center gap-1.5 text-[11px] text-slate-500">
                                                        <span
                                                            className="size-1.5 rounded-full"
                                                            style={{ backgroundColor: product.category.color }}
                                                        />
                                                        {product.category.name}
                                                    </span>
                                                )}
                                            </div>

                                            <div className="mt-4 flex items-end justify-between gap-2 border-t border-slate-100 pt-2.5">
                                                <span className="text-base font-bold text-slate-900 tabular-nums">
                                                    {formatMoney(product.price)}
                                                </span>
                                                <span
                                                    className={`rounded-md px-1.5 py-0.5 text-[10px] font-semibold tabular-nums ${
                                                        outOfStock
                                                            ? 'bg-rose-100 text-rose-700'
                                                            : lowStock
                                                              ? 'bg-amber-100 text-amber-800'
                                                              : 'bg-slate-100 text-slate-600'
                                                    }`}
                                                >
                                                    {outOfStock ? 'Sold out' : `${product.stock} ${product.unit}`}
                                                </span>
                                            </div>
                                        </button>
                                    );
                                })}
                            </div>
                        )}
                    </section>

                    <aside className="flex flex-col border-t border-slate-200 bg-white lg:col-span-5 lg:border-t-0 lg:border-l xl:col-span-4">
                        <div className="border-b border-slate-100 p-4">
                            <div className="flex items-center justify-between gap-2">
                                <h2 className="text-sm font-semibold text-slate-900">
                                    Current Order{' '}
                                    <span className="ml-1 rounded-full bg-slate-100 px-2 py-0.5 text-xs text-slate-600 tabular-nums">
                                        {totalItemsCount}
                                    </span>
                                </h2>
                                {cart.length > 0 && (
                                    <button
                                        type="button"
                                        onClick={clearRegister}
                                        className="text-xs font-medium text-rose-600 hover:underline"
                                    >
                                        Clear cart
                                    </button>
                                )}
                            </div>

                            <div className="mt-3">
                                <label htmlFor="pos-customer" className="sr-only">
                                    Customer
                                </label>
                                <select
                                    id="pos-customer"
                                    value={customerId}
                                    onChange={(event) => setCustomerId(event.target.value)}
                                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-800 focus:border-slate-900 focus:bg-white focus:outline-none"
                                >
                                    <option value="">Walk-in Customer (Guest)</option>
                                    {customers.map((customer) => (
                                        <option key={customer.id} value={customer.id}>
                                            {customer.name}
                                            {customer.phone ? ` (${customer.phone})` : ''} — {customer.loyalty_points}{' '}
                                            pts
                                        </option>
                                    ))}
                                </select>
                            </div>
                        </div>

                        <div className="flex-1 divide-y divide-slate-100 overflow-y-auto px-4">
                            {cart.length === 0 ? (
                                <div className="flex h-52 flex-col items-center justify-center text-center">
                                    <p className="text-sm font-medium text-slate-500">Cart is empty</p>
                                    <p className="mt-1 text-xs text-slate-400">
                                        Select items from the catalog to begin ringing up a sale.
                                    </p>
                                </div>
                            ) : (
                                cart.map(({ product, quantity }) => {
                                    const lineTotal = (toAmount(product.price) * quantity).toFixed(2);
                                    return (
                                        <div key={product.id} className="flex items-center justify-between gap-3 py-3">
                                            <div className="min-w-0 flex-1">
                                                <p className="truncate text-sm font-medium text-slate-900">
                                                    {product.name}
                                                </p>
                                                <p className="text-xs text-slate-500 tabular-nums">
                                                    {formatMoney(product.price)} / {product.unit}
                                                </p>
                                            </div>

                                            <div className="flex items-center gap-1.5">
                                                <button
                                                    type="button"
                                                    onClick={() => updateQuantity(product.id, quantity - 1)}
                                                    aria-label={`Decrease ${product.name}`}
                                                    className="flex size-7 items-center justify-center rounded-lg border border-slate-200 text-sm font-semibold text-slate-700 hover:bg-slate-100"
                                                >
                                                    −
                                                </button>
                                                <input
                                                    type="number"
                                                    min={1}
                                                    max={product.stock}
                                                    value={quantity}
                                                    aria-label={`${product.name} quantity`}
                                                    onChange={(event) =>
                                                        updateQuantity(
                                                            product.id,
                                                            Number.parseInt(event.target.value || '0', 10),
                                                        )
                                                    }
                                                    className="w-12 rounded-lg border border-slate-200 py-1 text-center text-xs font-semibold text-slate-900 tabular-nums"
                                                />
                                                <button
                                                    type="button"
                                                    disabled={quantity >= product.stock}
                                                    onClick={() => updateQuantity(product.id, quantity + 1)}
                                                    aria-label={`Increase ${product.name}`}
                                                    className="flex size-7 items-center justify-center rounded-lg border border-slate-200 text-sm font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-40"
                                                >
                                                    +
                                                </button>
                                            </div>

                                            <p className="w-20 text-right text-sm font-semibold text-slate-900 tabular-nums">
                                                {formatMoney(lineTotal)}
                                            </p>
                                        </div>
                                    );
                                })
                            )}
                        </div>

                        <div className="space-y-3 border-t border-slate-200 bg-slate-50/80 p-4">
                            {Object.keys(errors).length > 0 && (
                                <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700">
                                    {Object.values(errors).map((msg, i) => (
                                        <p key={i}>{msg}</p>
                                    ))}
                                </div>
                            )}

                            <div className="grid grid-cols-2 gap-2.5">
                                <div>
                                    <label
                                        htmlFor="pos-discount"
                                        className="block text-[11px] font-medium text-slate-600"
                                    >
                                        Discount ($)
                                    </label>
                                    <input
                                        id="pos-discount"
                                        type="number"
                                        min="0"
                                        step="0.01"
                                        value={discountInput}
                                        onChange={(event) => setDiscountInput(event.target.value)}
                                        className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-900 tabular-nums"
                                    />
                                </div>
                                <div>
                                    <label htmlFor="pos-tax" className="block text-[11px] font-medium text-slate-600">
                                        Tax Rate (%)
                                    </label>
                                    <input
                                        id="pos-tax"
                                        type="number"
                                        min="0"
                                        max="100"
                                        step="0.01"
                                        value={taxRateInput}
                                        onChange={(event) => setTaxRateInput(event.target.value)}
                                        className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-900 tabular-nums"
                                    />
                                </div>
                            </div>

                            <div className="space-y-1 rounded-xl border border-slate-200 bg-white p-3 text-xs tabular-nums">
                                <div className="flex justify-between text-slate-500">
                                    <span>Subtotal</span>
                                    <span>{formatMoney(subtotalCents / 100)}</span>
                                </div>
                                {discountCents > 0 && (
                                    <div className="flex justify-between text-emerald-700">
                                        <span>Discount</span>
                                        <span>-{formatMoney(discountCents / 100)}</span>
                                    </div>
                                )}
                                <div className="flex justify-between text-slate-500">
                                    <span>Tax ({taxRate.toFixed(2)}%)</span>
                                    <span>{formatMoney(taxCents / 100)}</span>
                                </div>
                                <div className="flex justify-between border-t border-slate-100 pt-2 text-base font-bold text-slate-900">
                                    <span>Total Due</span>
                                    <span>{formatMoney(totalDollars)}</span>
                                </div>
                            </div>

                            <div>
                                <p className="mb-1.5 text-[11px] font-medium text-slate-600">Payment Method</p>
                                <div className="grid grid-cols-4 gap-1.5">
                                    {paymentMethods.map((method) => (
                                        <button
                                            key={method}
                                            type="button"
                                            onClick={() => setPaymentMethod(method)}
                                            className={`rounded-lg py-2 text-xs font-semibold transition ${
                                                paymentMethod === method
                                                    ? 'bg-slate-900 text-white'
                                                    : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
                                            }`}
                                        >
                                            {paymentMethodLabel(method)}
                                        </button>
                                    ))}
                                </div>
                            </div>

                            {paymentMethod === 'cash' && (
                                <div className="space-y-2">
                                    <div className="flex items-center justify-between gap-2">
                                        <label
                                            htmlFor="cash-tendered"
                                            className="text-[11px] font-medium text-slate-600"
                                        >
                                            Cash Tendered ($)
                                        </label>
                                        <span
                                            className={`text-xs font-semibold tabular-nums ${
                                                changeCents >= 0 ? 'text-emerald-700' : 'text-rose-600'
                                            }`}
                                        >
                                            {changeCents >= 0
                                                ? `Change: ${formatMoney(changeCents / 100)}`
                                                : `Short: ${formatMoney(Math.abs(changeCents) / 100)}`}
                                        </span>
                                    </div>
                                    <input
                                        id="cash-tendered"
                                        type="number"
                                        min="0"
                                        step="0.01"
                                        placeholder={totalDollars.toFixed(2)}
                                        value={cashTendered}
                                        onChange={(event) => setCashTendered(event.target.value)}
                                        className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-900 tabular-nums"
                                    />
                                    <div className="flex flex-wrap gap-1.5">
                                        {[
                                            { label: 'Exact', amount: totalDollars },
                                            { label: '$10', amount: 10 },
                                            { label: '$20', amount: 20 },
                                            { label: '$50', amount: 50 },
                                            { label: '$100', amount: 100 },
                                        ].map((preset) => (
                                            <button
                                                key={preset.label}
                                                type="button"
                                                onClick={() => setCashTendered(preset.amount.toFixed(2))}
                                                className="rounded-md border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 tabular-nums hover:bg-slate-100"
                                            >
                                                {preset.label}
                                            </button>
                                        ))}
                                    </div>
                                </div>
                            )}

                            <input
                                type="text"
                                value={notes}
                                onChange={(event) => setNotes(event.target.value)}
                                placeholder="Order note (optional)..."
                                aria-label="Order note"
                                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-800 placeholder:text-slate-400"
                            />

                            <button
                                type="button"
                                disabled={!canSubmit}
                                onClick={handleCompleteSale}
                                className="w-full rounded-xl bg-emerald-600 px-4 py-3 text-sm font-bold text-white shadow-xs transition hover:bg-emerald-500 disabled:cursor-not-allowed disabled:opacity-50"
                            >
                                {submitting ? 'Processing Sale...' : `Charge ${formatMoney(totalDollars)}`}
                            </button>
                        </div>
                    </aside>
                </div>

                <Modal
                    open={receiptModalSale !== null}
                    onClose={() => setReceiptModalSale(null)}
                    title="Sale Completed"
                    subtitle={receiptModalSale ? `Receipt ${receiptModalSale.receipt_number}` : undefined}
                >
                    {receiptModalSale && (
                        <div className="space-y-5">
                            {receiptModalSale.payment_method === 'cash' && (
                                <div className="no-print rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 text-center">
                                    <p className="text-xs font-medium text-emerald-800">Change Due to Customer</p>
                                    <p className="mt-0.5 text-2xl font-bold text-emerald-900 tabular-nums">
                                        {formatMoney(receiptModalSale.change_amount)}
                                    </p>
                                </div>
                            )}

                            <ReceiptCard sale={receiptModalSale} />

                            <div className="no-print flex justify-end gap-2.5 pt-2">
                                <button
                                    type="button"
                                    onClick={() => window.print()}
                                    className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                                >
                                    Print Receipt
                                </button>
                                <button
                                    type="button"
                                    onClick={() => {
                                        setReceiptModalSale(null);
                                        router.get('/pos', {}, { preserveState: true, replace: true });
                                    }}
                                    className="rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800"
                                >
                                    Start Next Sale
                                </button>
                            </div>
                        </div>
                    )}
                </Modal>

                <Modal
                    open={newCustomerOpen}
                    onClose={() => setNewCustomerOpen(false)}
                    title="Quick-Add Customer"
                    subtitle="Register a customer without leaving the POS terminal"
                >
                    <Form
                        action="/customers"
                        method="post"
                        onSuccess={() => setNewCustomerOpen(false)}
                        className="space-y-4"
                    >
                        {({ errors: formErrors, processing }) => (
                            <>
                                <div>
                                    <label htmlFor="qc-name" className="block text-xs font-medium text-slate-700">
                                        Full Name *
                                    </label>
                                    <input
                                        id="qc-name"
                                        name="name"
                                        required
                                        autoFocus
                                        className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                                    />
                                    {formErrors.name && <p className="mt-1 text-xs text-rose-600">{formErrors.name}</p>}
                                </div>
                                <div className="grid gap-3 sm:grid-cols-2">
                                    <div>
                                        <label htmlFor="qc-phone" className="block text-xs font-medium text-slate-700">
                                            Phone
                                        </label>
                                        <input
                                            id="qc-phone"
                                            name="phone"
                                            className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                                        />
                                        {formErrors.phone && (
                                            <p className="mt-1 text-xs text-rose-600">{formErrors.phone}</p>
                                        )}
                                    </div>
                                    <div>
                                        <label htmlFor="qc-email" className="block text-xs font-medium text-slate-700">
                                            Email
                                        </label>
                                        <input
                                            id="qc-email"
                                            name="email"
                                            type="email"
                                            className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                                        />
                                        {formErrors.email && (
                                            <p className="mt-1 text-xs text-rose-600">{formErrors.email}</p>
                                        )}
                                    </div>
                                </div>
                                <div className="flex justify-end gap-2 pt-2">
                                    <button
                                        type="button"
                                        onClick={() => setNewCustomerOpen(false)}
                                        className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"
                                    >
                                        Cancel
                                    </button>
                                    <button
                                        type="submit"
                                        disabled={processing}
                                        className="rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-50"
                                    >
                                        {processing ? 'Saving...' : 'Save Customer'}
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
