import { Form, Head, router, usePage } from '@inertiajs/react';
import { useState } from 'react';
import type { FormEvent } from 'react';
import Modal from '@/components/Modal';
import Pagination from '@/components/Pagination';
import AppLayout from '@/layouts/AppLayout';
import { formatDateTime, formatMoney } from '@/types/pos';
import type { Category, Paginator, Product, SharedProps, StockMovement } from '@/types/pos';

interface ProductFilters {
    search: string;
    category_id: number;
    stock: string;
}

interface ProductStats {
    total: number;
    lowStock: number;
    outOfStock: number;
    inventoryValue: string;
}

interface ProductsIndexProps {
    products: Paginator<Product>;
    categories: Category[];
    movements: StockMovement[];
    filters: ProductFilters;
    stats: ProductStats;
}

const presetColors = ['#0f172a', '#0284c7', '#059669', '#d97706', '#dc2626', '#7c3aed', '#db2777'];

export default function ProductsIndex({ products, categories, movements, filters, stats }: ProductsIndexProps) {
    const { auth } = usePage<SharedProps>().props;
    const canManage = auth?.user?.canManageCatalog ?? false;

    const [search, setSearch] = useState(filters.search ?? '');
    const [categoryId, setCategoryId] = useState(filters.category_id ? String(filters.category_id) : '');
    const [stockFilter, setStockFilter] = useState(filters.stock ?? '');

    const [createOpen, setCreateOpen] = useState(false);
    const [editProduct, setEditProduct] = useState<Product | null>(null);
    const [stockTarget, setStockTarget] = useState<Product | null>(null);
    const [deleteTarget, setDeleteTarget] = useState<Product | null>(null);
    const [categoriesModalOpen, setCategoriesModalOpen] = useState(false);
    const [newCategoryColor, setNewCategoryColor] = useState('#059669');

    function handleFilterSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        router.get(
            '/products',
            {
                search: search || undefined,
                category_id: categoryId || undefined,
                stock: stockFilter || undefined,
            },
            { preserveState: true },
        );
    }

    function resetFilters() {
        setSearch('');
        setCategoryId('');
        setStockFilter('');
        router.get('/products');
    }

    return (
        <>
            <Head title="Products & Stock — EXLA POS" />
            <AppLayout
                title="Products & Inventory"
                subtitle="Manage catalog SKUs, pricing, categories, and stock movements"
                actions={
                    canManage ? (
                        <>
                            <button
                                type="button"
                                onClick={() => setCategoriesModalOpen(true)}
                                className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                            >
                                Categories ({categories.length})
                            </button>
                            <button
                                type="button"
                                onClick={() => setCreateOpen(true)}
                                className="rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800"
                            >
                                + Add Product
                            </button>
                        </>
                    ) : null
                }
            >
                <div className="space-y-6">
                    <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
                            <p className="text-xs font-medium text-slate-500">Total SKUs</p>
                            <p className="mt-2 text-2xl font-semibold text-slate-900 tabular-nums">{stats.total}</p>
                        </div>
                        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
                            <p className="text-xs font-medium text-slate-500">Active Retail Value</p>
                            <p className="mt-2 text-2xl font-semibold text-slate-900 tabular-nums">
                                {formatMoney(stats.inventoryValue)}
                            </p>
                        </div>
                        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
                            <p className="text-xs font-medium text-slate-500">Low Stock Items</p>
                            <p className="mt-2 text-2xl font-semibold text-amber-600 tabular-nums">{stats.lowStock}</p>
                        </div>
                        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
                            <p className="text-xs font-medium text-slate-500">Out of Stock</p>
                            <p className="mt-2 text-2xl font-semibold text-rose-600 tabular-nums">{stats.outOfStock}</p>
                        </div>
                    </section>

                    <form
                        onSubmit={handleFilterSubmit}
                        className="flex flex-wrap items-center gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs"
                    >
                        <input
                            type="search"
                            value={search}
                            onChange={(event) => setSearch(event.target.value)}
                            placeholder="Search name, SKU, or barcode..."
                            aria-label="Search products"
                            className="min-w-52 flex-1 rounded-xl border border-slate-300 px-3.5 py-2 text-xs text-slate-900"
                        />
                        <select
                            value={categoryId}
                            onChange={(event) => setCategoryId(event.target.value)}
                            aria-label="Filter category"
                            className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-slate-800"
                        >
                            <option value="">All Categories</option>
                            {categories.map((cat) => (
                                <option key={cat.id} value={cat.id}>
                                    {cat.name}
                                </option>
                            ))}
                        </select>
                        <select
                            value={stockFilter}
                            onChange={(event) => setStockFilter(event.target.value)}
                            aria-label="Filter stock status"
                            className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-slate-800"
                        >
                            <option value="">All Stock States</option>
                            <option value="low">Low Stock</option>
                            <option value="out">Out of Stock</option>
                            <option value="active">Active Only</option>
                            <option value="inactive">Archived / Inactive</option>
                        </select>
                        <button
                            type="submit"
                            className="rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800"
                        >
                            Apply
                        </button>
                        {(search || categoryId || stockFilter) && (
                            <button
                                type="button"
                                onClick={resetFilters}
                                className="rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-600 hover:bg-slate-50"
                            >
                                Reset
                            </button>
                        )}
                    </form>

                    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xs">
                        {products.data.length === 0 ? (
                            <div className="p-12 text-center">
                                <p className="text-sm font-medium text-slate-700">No products found</p>
                                <p className="mt-1 text-xs text-slate-400">
                                    Add products or clear your current search filters.
                                </p>
                            </div>
                        ) : (
                            <div className="overflow-x-auto">
                                <table className="w-full text-left text-sm">
                                    <thead className="border-b border-slate-200 bg-slate-50/80 text-xs font-medium text-slate-500">
                                        <tr>
                                            <th className="px-5 py-3.5">Product</th>
                                            <th className="px-5 py-3.5">SKU / Barcode</th>
                                            <th className="px-5 py-3.5">Category</th>
                                            <th className="px-5 py-3.5 text-right">Price</th>
                                            {canManage && <th className="px-5 py-3.5 text-right">Cost</th>}
                                            <th className="px-5 py-3.5 text-right">Stock</th>
                                            <th className="px-5 py-3.5">Status</th>
                                            {canManage && <th className="px-5 py-3.5 text-right">Actions</th>}
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-100">
                                        {products.data.map((product) => {
                                            const outOfStock = product.stock <= 0;
                                            const lowStock =
                                                !outOfStock && product.stock <= product.low_stock_threshold;
                                            return (
                                                <tr key={product.id} className="hover:bg-slate-50/70">
                                                    <td className="px-5 py-3.5">
                                                        <p className="font-medium text-slate-900">{product.name}</p>
                                                        {product.description && (
                                                            <p className="max-w-xs truncate text-xs text-slate-400">
                                                                {product.description}
                                                            </p>
                                                        )}
                                                    </td>
                                                    <td className="px-5 py-3.5 font-mono text-xs text-slate-600">
                                                        <div>{product.sku}</div>
                                                        {product.barcode && (
                                                            <div className="text-[11px] text-slate-400">
                                                                {product.barcode}
                                                            </div>
                                                        )}
                                                    </td>
                                                    <td className="px-5 py-3.5 text-xs">
                                                        {product.category ? (
                                                            <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 px-2.5 py-0.5 font-medium text-slate-700">
                                                                <span
                                                                    className="size-2 rounded-full"
                                                                    style={{
                                                                        backgroundColor: product.category.color,
                                                                    }}
                                                                />
                                                                {product.category.name}
                                                            </span>
                                                        ) : (
                                                            <span className="text-slate-400">Uncategorized</span>
                                                        )}
                                                    </td>
                                                    <td className="px-5 py-3.5 text-right font-semibold text-slate-900 tabular-nums">
                                                        {formatMoney(product.price)}
                                                    </td>
                                                    {canManage && (
                                                        <td className="px-5 py-3.5 text-right text-xs text-slate-500 tabular-nums">
                                                            {formatMoney(product.cost)}
                                                        </td>
                                                    )}
                                                    <td className="px-5 py-3.5 text-right tabular-nums">
                                                        <span
                                                            className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                                                                outOfStock
                                                                    ? 'bg-rose-100 text-rose-700'
                                                                    : lowStock
                                                                      ? 'bg-amber-100 text-amber-800'
                                                                      : 'bg-emerald-50 text-emerald-800'
                                                            }`}
                                                        >
                                                            {product.stock} {product.unit}
                                                        </span>
                                                    </td>
                                                    <td className="px-5 py-3.5">
                                                        <span
                                                            className={`inline-flex rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                                                                product.active
                                                                    ? 'bg-slate-900 text-white'
                                                                    : 'bg-slate-100 text-slate-500'
                                                            }`}
                                                        >
                                                            {product.active ? 'Active' : 'Hidden'}
                                                        </span>
                                                    </td>
                                                    {canManage && (
                                                        <td className="px-5 py-3.5 text-right">
                                                            <div className="inline-flex items-center gap-1.5">
                                                                <button
                                                                    type="button"
                                                                    onClick={() => setStockTarget(product)}
                                                                    className="rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-800 hover:bg-emerald-100"
                                                                >
                                                                    Stock ±
                                                                </button>
                                                                <button
                                                                    type="button"
                                                                    onClick={() => setEditProduct(product)}
                                                                    className="rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100"
                                                                >
                                                                    Edit
                                                                </button>
                                                                <button
                                                                    type="button"
                                                                    onClick={() => setDeleteTarget(product)}
                                                                    className="rounded-lg border border-rose-200 px-2.5 py-1 text-xs font-medium text-rose-600 hover:bg-rose-50"
                                                                >
                                                                    Delete
                                                                </button>
                                                            </div>
                                                        </td>
                                                    )}
                                                </tr>
                                            );
                                        })}
                                    </tbody>
                                </table>
                            </div>
                        )}
                        <Pagination paginator={products} />
                    </div>

                    <section className="rounded-2xl border border-slate-200 bg-white shadow-2xs">
                        <div className="border-b border-slate-100 px-5 py-4">
                            <h2 className="text-sm font-semibold text-slate-900">Recent Stock Ledger</h2>
                            <p className="text-xs text-slate-500">
                                Automatic audit trail of sales, restocks, voids, and manual adjustments
                            </p>
                        </div>
                        {movements.length === 0 ? (
                            <p className="p-6 text-center text-xs text-slate-400">
                                No inventory movements recorded yet.
                            </p>
                        ) : (
                            <div className="overflow-x-auto">
                                <table className="w-full text-left text-xs">
                                    <thead className="border-b border-slate-100 bg-slate-50/70 font-medium text-slate-500">
                                        <tr>
                                            <th className="px-5 py-2.5">Timestamp</th>
                                            <th className="px-5 py-2.5">Product</th>
                                            <th className="px-5 py-2.5">Type</th>
                                            <th className="px-5 py-2.5 text-right">Delta</th>
                                            <th className="px-5 py-2.5 text-right">Balance</th>
                                            <th className="px-5 py-2.5">Staff / Note</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-100 tabular-nums">
                                        {movements.map((mv) => (
                                            <tr key={mv.id}>
                                                <td className="px-5 py-2.5 text-slate-500">
                                                    {formatDateTime(mv.created_at)}
                                                </td>
                                                <td className="px-5 py-2.5 font-medium text-slate-900">
                                                    {mv.product?.name ?? `#${mv.product_id}`}
                                                </td>
                                                <td className="px-5 py-2.5 uppercase">{mv.kind}</td>
                                                <td
                                                    className={`px-5 py-2.5 text-right font-semibold ${
                                                        mv.quantity_change > 0 ? 'text-emerald-700' : 'text-rose-600'
                                                    }`}
                                                >
                                                    {mv.quantity_change > 0
                                                        ? `+${mv.quantity_change}`
                                                        : mv.quantity_change}
                                                </td>
                                                <td className="px-5 py-2.5 text-right text-slate-700">
                                                    {mv.stock_after}
                                                </td>
                                                <td className="px-5 py-2.5 text-slate-500">
                                                    {mv.user?.name ? `${mv.user.name}` : 'System'}
                                                    {mv.note ? ` — ${mv.note}` : ''}
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        )}
                    </section>
                </div>

                <Modal
                    open={createOpen}
                    onClose={() => setCreateOpen(false)}
                    title="Add New Product"
                    subtitle="Create a catalog SKU with initial inventory"
                    maxWidthClass="max-w-xl"
                >
                    <Form action="/products" method="post" onSuccess={() => setCreateOpen(false)} className="space-y-4">
                        {({ errors, processing }) => (
                            <>
                                <div className="grid gap-3 sm:grid-cols-2">
                                    <div className="sm:col-span-2">
                                        <label htmlFor="np-name" className="block text-xs font-medium text-slate-700">
                                            Product Name *
                                        </label>
                                        <input
                                            id="np-name"
                                            name="name"
                                            required
                                            autoFocus
                                            className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                                        />
                                        {errors.name && <p className="mt-1 text-xs text-rose-600">{errors.name}</p>}
                                    </div>
                                    <div>
                                        <label htmlFor="np-sku" className="block text-xs font-medium text-slate-700">
                                            SKU *
                                        </label>
                                        <input
                                            id="np-sku"
                                            name="sku"
                                            required
                                            placeholder="BEV-001"
                                            className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 font-mono text-sm uppercase"
                                        />
                                        {errors.sku && <p className="mt-1 text-xs text-rose-600">{errors.sku}</p>}
                                    </div>
                                    <div>
                                        <label
                                            htmlFor="np-barcode"
                                            className="block text-xs font-medium text-slate-700"
                                        >
                                            Barcode (EAN / UPC)
                                        </label>
                                        <input
                                            id="np-barcode"
                                            name="barcode"
                                            placeholder="899100210112"
                                            className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 font-mono text-sm"
                                        />
                                        {errors.barcode && (
                                            <p className="mt-1 text-xs text-rose-600">{errors.barcode}</p>
                                        )}
                                    </div>
                                    <div>
                                        <label htmlFor="np-cat" className="block text-xs font-medium text-slate-700">
                                            Category
                                        </label>
                                        <select
                                            id="np-cat"
                                            name="category_id"
                                            defaultValue=""
                                            className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
                                        >
                                            <option value="">Uncategorized</option>
                                            {categories.map((cat) => (
                                                <option key={cat.id} value={cat.id}>
                                                    {cat.name}
                                                </option>
                                            ))}
                                        </select>
                                    </div>
                                    <div>
                                        <label htmlFor="np-unit" className="block text-xs font-medium text-slate-700">
                                            Unit *
                                        </label>
                                        <input
                                            id="np-unit"
                                            name="unit"
                                            defaultValue="pcs"
                                            required
                                            className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                                        />
                                    </div>
                                    <div>
                                        <label htmlFor="np-price" className="block text-xs font-medium text-slate-700">
                                            Selling Price ($) *
                                        </label>
                                        <input
                                            id="np-price"
                                            name="price"
                                            type="number"
                                            step="0.01"
                                            min="0"
                                            required
                                            className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm tabular-nums"
                                        />
                                        {errors.price && <p className="mt-1 text-xs text-rose-600">{errors.price}</p>}
                                    </div>
                                    <div>
                                        <label htmlFor="np-cost" className="block text-xs font-medium text-slate-700">
                                            Unit Cost ($)
                                        </label>
                                        <input
                                            id="np-cost"
                                            name="cost"
                                            type="number"
                                            step="0.01"
                                            min="0"
                                            defaultValue="0.00"
                                            className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm tabular-nums"
                                        />
                                        {errors.cost && <p className="mt-1 text-xs text-rose-600">{errors.cost}</p>}
                                    </div>
                                    <div>
                                        <label htmlFor="np-stock" className="block text-xs font-medium text-slate-700">
                                            Initial Stock
                                        </label>
                                        <input
                                            id="np-stock"
                                            name="stock"
                                            type="number"
                                            min="0"
                                            defaultValue={20}
                                            className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm tabular-nums"
                                        />
                                        {errors.stock && <p className="mt-1 text-xs text-rose-600">{errors.stock}</p>}
                                    </div>
                                    <div>
                                        <label htmlFor="np-low" className="block text-xs font-medium text-slate-700">
                                            Low-Stock Alert Threshold
                                        </label>
                                        <input
                                            id="np-low"
                                            name="low_stock_threshold"
                                            type="number"
                                            min="0"
                                            defaultValue={5}
                                            className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm tabular-nums"
                                        />
                                    </div>
                                    <div className="sm:col-span-2">
                                        <label htmlFor="np-desc" className="block text-xs font-medium text-slate-700">
                                            Description
                                        </label>
                                        <input
                                            id="np-desc"
                                            name="description"
                                            className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                                        />
                                    </div>
                                </div>
                                <label className="flex items-center gap-2 text-xs font-medium text-slate-700">
                                    <input
                                        type="checkbox"
                                        name="active"
                                        value="1"
                                        defaultChecked
                                        className="size-4 rounded border-slate-300"
                                    />
                                    Available for sale on POS Register
                                </label>
                                <div className="flex justify-end gap-2 pt-2">
                                    <button
                                        type="button"
                                        onClick={() => setCreateOpen(false)}
                                        className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700"
                                    >
                                        Cancel
                                    </button>
                                    <button
                                        type="submit"
                                        disabled={processing}
                                        className="rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-50"
                                    >
                                        {processing ? 'Creating...' : 'Create Product'}
                                    </button>
                                </div>
                            </>
                        )}
                    </Form>
                </Modal>

                <Modal
                    open={editProduct !== null}
                    onClose={() => setEditProduct(null)}
                    title="Edit Product"
                    subtitle={editProduct?.sku}
                    maxWidthClass="max-w-xl"
                >
                    {editProduct && (
                        <Form
                            key={editProduct.id}
                            action={`/products/${editProduct.id}`}
                            method="patch"
                            onSuccess={() => setEditProduct(null)}
                            className="space-y-4"
                        >
                            {({ errors, processing }) => (
                                <>
                                    <div className="grid gap-3 sm:grid-cols-2">
                                        <div className="sm:col-span-2">
                                            <label
                                                htmlFor="ep-name"
                                                className="block text-xs font-medium text-slate-700"
                                            >
                                                Product Name *
                                            </label>
                                            <input
                                                id="ep-name"
                                                name="name"
                                                defaultValue={editProduct.name}
                                                required
                                                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                                            />
                                            {errors.name && <p className="mt-1 text-xs text-rose-600">{errors.name}</p>}
                                        </div>
                                        <div>
                                            <label
                                                htmlFor="ep-sku"
                                                className="block text-xs font-medium text-slate-700"
                                            >
                                                SKU *
                                            </label>
                                            <input
                                                id="ep-sku"
                                                name="sku"
                                                defaultValue={editProduct.sku}
                                                required
                                                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 font-mono text-sm uppercase"
                                            />
                                            {errors.sku && <p className="mt-1 text-xs text-rose-600">{errors.sku}</p>}
                                        </div>
                                        <div>
                                            <label
                                                htmlFor="ep-barcode"
                                                className="block text-xs font-medium text-slate-700"
                                            >
                                                Barcode
                                            </label>
                                            <input
                                                id="ep-barcode"
                                                name="barcode"
                                                defaultValue={editProduct.barcode ?? ''}
                                                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 font-mono text-sm"
                                            />
                                        </div>
                                        <div>
                                            <label
                                                htmlFor="ep-cat"
                                                className="block text-xs font-medium text-slate-700"
                                            >
                                                Category
                                            </label>
                                            <select
                                                id="ep-cat"
                                                name="category_id"
                                                defaultValue={editProduct.category_id ?? ''}
                                                className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
                                            >
                                                <option value="">Uncategorized</option>
                                                {categories.map((cat) => (
                                                    <option key={cat.id} value={cat.id}>
                                                        {cat.name}
                                                    </option>
                                                ))}
                                            </select>
                                        </div>
                                        <div>
                                            <label
                                                htmlFor="ep-unit"
                                                className="block text-xs font-medium text-slate-700"
                                            >
                                                Unit *
                                            </label>
                                            <input
                                                id="ep-unit"
                                                name="unit"
                                                defaultValue={editProduct.unit}
                                                required
                                                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                                            />
                                        </div>
                                        <div>
                                            <label
                                                htmlFor="ep-price"
                                                className="block text-xs font-medium text-slate-700"
                                            >
                                                Selling Price ($) *
                                            </label>
                                            <input
                                                id="ep-price"
                                                name="price"
                                                type="number"
                                                step="0.01"
                                                min="0"
                                                defaultValue={editProduct.price}
                                                required
                                                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm tabular-nums"
                                            />
                                            {errors.price && (
                                                <p className="mt-1 text-xs text-rose-600">{errors.price}</p>
                                            )}
                                        </div>
                                        <div>
                                            <label
                                                htmlFor="ep-cost"
                                                className="block text-xs font-medium text-slate-700"
                                            >
                                                Unit Cost ($)
                                            </label>
                                            <input
                                                id="ep-cost"
                                                name="cost"
                                                type="number"
                                                step="0.01"
                                                min="0"
                                                defaultValue={editProduct.cost}
                                                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm tabular-nums"
                                            />
                                        </div>
                                        <div>
                                            <label
                                                htmlFor="ep-low"
                                                className="block text-xs font-medium text-slate-700"
                                            >
                                                Low-Stock Alert Threshold
                                            </label>
                                            <input
                                                id="ep-low"
                                                name="low_stock_threshold"
                                                type="number"
                                                min="0"
                                                defaultValue={editProduct.low_stock_threshold}
                                                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm tabular-nums"
                                            />
                                        </div>
                                        <div className="sm:col-span-2">
                                            <label
                                                htmlFor="ep-desc"
                                                className="block text-xs font-medium text-slate-700"
                                            >
                                                Description
                                            </label>
                                            <input
                                                id="ep-desc"
                                                name="description"
                                                defaultValue={editProduct.description ?? ''}
                                                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                                            />
                                        </div>
                                    </div>
                                    <label className="flex items-center gap-2 text-xs font-medium text-slate-700">
                                        <input
                                            type="checkbox"
                                            name="active"
                                            value="1"
                                            defaultChecked={editProduct.active}
                                            className="size-4 rounded border-slate-300"
                                        />
                                        Available for sale on POS Register
                                    </label>
                                    <div className="flex justify-end gap-2 pt-2">
                                        <button
                                            type="button"
                                            onClick={() => setEditProduct(null)}
                                            className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700"
                                        >
                                            Cancel
                                        </button>
                                        <button
                                            type="submit"
                                            disabled={processing}
                                            className="rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-50"
                                        >
                                            {processing ? 'Saving...' : 'Save Changes'}
                                        </button>
                                    </div>
                                </>
                            )}
                        </Form>
                    )}
                </Modal>

                <Modal
                    open={stockTarget !== null}
                    onClose={() => setStockTarget(null)}
                    title="Adjust Product Stock"
                    subtitle={
                        stockTarget
                            ? `${stockTarget.name} — Current stock: ${stockTarget.stock} ${stockTarget.unit}`
                            : undefined
                    }
                >
                    {stockTarget && (
                        <Form
                            key={stockTarget.id}
                            action={`/products/${stockTarget.id}/stock`}
                            method="post"
                            onSuccess={() => setStockTarget(null)}
                            className="space-y-4"
                        >
                            {({ errors, processing }) => (
                                <>
                                    <div className="grid gap-3 sm:grid-cols-2">
                                        <div>
                                            <label
                                                htmlFor="st-kind"
                                                className="block text-xs font-medium text-slate-700"
                                            >
                                                Movement Type
                                            </label>
                                            <select
                                                id="st-kind"
                                                name="kind"
                                                defaultValue="restock"
                                                className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
                                            >
                                                <option value="restock">Supplier Restock (+)</option>
                                                <option value="adjustment">Manual Count Adjustment (±)</option>
                                            </select>
                                        </div>
                                        <div>
                                            <label
                                                htmlFor="st-qty"
                                                className="block text-xs font-medium text-slate-700"
                                            >
                                                Quantity Change *
                                            </label>
                                            <input
                                                id="st-qty"
                                                name="quantity_change"
                                                type="number"
                                                defaultValue={10}
                                                required
                                                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm tabular-nums"
                                            />
                                            {errors.quantity_change && (
                                                <p className="mt-1 text-xs text-rose-600">{errors.quantity_change}</p>
                                            )}
                                        </div>
                                    </div>
                                    <div>
                                        <label htmlFor="st-note" className="block text-xs font-medium text-slate-700">
                                            Note / PO Reference
                                        </label>
                                        <input
                                            id="st-note"
                                            name="note"
                                            placeholder="e.g. Morning delivery batch #42"
                                            className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                                        />
                                    </div>
                                    <div className="flex justify-end gap-2 pt-2">
                                        <button
                                            type="button"
                                            onClick={() => setStockTarget(null)}
                                            className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700"
                                        >
                                            Cancel
                                        </button>
                                        <button
                                            type="submit"
                                            disabled={processing}
                                            className="rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-500 disabled:opacity-50"
                                        >
                                            {processing ? 'Updating...' : 'Apply Stock Update'}
                                        </button>
                                    </div>
                                </>
                            )}
                        </Form>
                    )}
                </Modal>

                <Modal
                    open={deleteTarget !== null}
                    onClose={() => setDeleteTarget(null)}
                    title="Delete Product"
                    subtitle={
                        deleteTarget
                            ? `Remove "${deleteTarget.name}" (${deleteTarget.sku}) from the catalog? Past sales receipts will retain its snapshot.`
                            : undefined
                    }
                >
                    {deleteTarget && (
                        <div className="flex justify-end gap-2">
                            <button
                                type="button"
                                autoFocus
                                onClick={() => setDeleteTarget(null)}
                                className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700"
                            >
                                Cancel
                            </button>
                            <button
                                type="button"
                                onClick={() => {
                                    router.delete(`/products/${deleteTarget.id}`, {
                                        onSuccess: () => setDeleteTarget(null),
                                    });
                                }}
                                className="rounded-xl bg-rose-600 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-500"
                            >
                                Delete Product
                            </button>
                        </div>
                    )}
                </Modal>

                <Modal
                    open={categoriesModalOpen}
                    onClose={() => setCategoriesModalOpen(false)}
                    title="Product Categories"
                    subtitle="Create or remove POS register categories"
                    maxWidthClass="max-w-xl"
                >
                    <div className="space-y-5">
                        <Form action="/categories" method="post" className="space-y-3 rounded-xl bg-slate-50 p-4">
                            {({ errors, processing }) => (
                                <>
                                    <div className="grid gap-3 sm:grid-cols-3">
                                        <div className="sm:col-span-2">
                                            <label
                                                htmlFor="cat-name"
                                                className="block text-xs font-medium text-slate-700"
                                            >
                                                New Category Name *
                                            </label>
                                            <input
                                                id="cat-name"
                                                name="name"
                                                required
                                                placeholder="e.g. Specialty Coffee"
                                                className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
                                            />
                                            {errors.name && <p className="mt-1 text-xs text-rose-600">{errors.name}</p>}
                                        </div>
                                        <div>
                                            <label className="block text-xs font-medium text-slate-700">Color</label>
                                            <input type="hidden" name="color" value={newCategoryColor} />
                                            <div className="mt-2 flex flex-wrap gap-1.5">
                                                {presetColors.map((hex) => (
                                                    <button
                                                        key={hex}
                                                        type="button"
                                                        onClick={() => setNewCategoryColor(hex)}
                                                        aria-label={`Select color ${hex}`}
                                                        style={{ backgroundColor: hex }}
                                                        className={`size-5 rounded-full ${
                                                            newCategoryColor === hex
                                                                ? 'ring-2 ring-slate-900 ring-offset-2'
                                                                : ''
                                                        }`}
                                                    />
                                                ))}
                                            </div>
                                        </div>
                                    </div>
                                    <div className="flex justify-end">
                                        <button
                                            type="submit"
                                            disabled={processing}
                                            className="rounded-xl bg-slate-900 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
                                        >
                                            {processing ? 'Adding...' : '+ Add Category'}
                                        </button>
                                    </div>
                                </>
                            )}
                        </Form>

                        <div className="divide-y divide-slate-100 rounded-xl border border-slate-200">
                            {categories.length === 0 ? (
                                <p className="p-4 text-center text-xs text-slate-400">No categories yet.</p>
                            ) : (
                                categories.map((cat) => (
                                    <div
                                        key={cat.id}
                                        className="flex items-center justify-between gap-3 px-4 py-2.5 text-sm"
                                    >
                                        <div className="flex items-center gap-2.5">
                                            <span
                                                className="size-3 rounded-full"
                                                style={{ backgroundColor: cat.color }}
                                            />
                                            <span className="font-medium text-slate-900">{cat.name}</span>
                                            <span className="text-xs text-slate-400 tabular-nums">
                                                ({cat.products_count ?? 0} SKUs)
                                            </span>
                                        </div>
                                        <button
                                            type="button"
                                            onClick={() => router.delete(`/categories/${cat.id}`)}
                                            className="text-xs font-medium text-rose-600 hover:underline"
                                        >
                                            Remove
                                        </button>
                                    </div>
                                ))
                            )}
                        </div>
                    </div>
                </Modal>
            </AppLayout>
        </>
    );
}
