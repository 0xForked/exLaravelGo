import { Form, Head, router, usePage } from '@inertiajs/react';
import { useState } from 'react';
import type { FormEvent } from 'react';
import Modal from '@/components/Modal';
import Pagination from '@/components/Pagination';
import AppLayout from '@/layouts/AppLayout';
import { formatMoney } from '@/types/pos';
import type { Customer, Paginator, SharedProps } from '@/types/pos';

interface CustomerStats {
    total: number;
    loyaltyPoints: number;
    memberRevenue: string;
}

interface CustomersIndexProps {
    customers: Paginator<Customer>;
    filters: { search: string };
    stats: CustomerStats;
}

export default function CustomersIndex({ customers, filters, stats }: CustomersIndexProps) {
    const { auth } = usePage<SharedProps>().props;
    const canDelete = auth?.user?.canManageCatalog ?? false;

    const [search, setSearch] = useState(filters.search ?? '');
    const [createOpen, setCreateOpen] = useState(false);
    const [editCustomer, setEditCustomer] = useState<Customer | null>(null);
    const [deleteTarget, setDeleteTarget] = useState<Customer | null>(null);

    function handleSearch(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        router.get('/customers', { search: search || undefined }, { preserveState: true });
    }

    return (
        <>
            <Head title="Customers — EXLA POS" />
            <AppLayout
                title="Customers & Loyalty"
                subtitle="Track repeat shoppers, loyalty points earned at checkout, and lifetime spend"
                actions={
                    <button
                        type="button"
                        onClick={() => setCreateOpen(true)}
                        className="rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800"
                    >
                        + Add Customer
                    </button>
                }
            >
                <div className="space-y-6">
                    <section className="grid gap-4 sm:grid-cols-3">
                        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
                            <p className="text-xs font-medium text-slate-500">Registered Customers</p>
                            <p className="mt-2 text-2xl font-semibold text-slate-900 tabular-nums">{stats.total}</p>
                        </div>
                        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
                            <p className="text-xs font-medium text-slate-500">Active Loyalty Points</p>
                            <p className="mt-2 text-2xl font-semibold text-emerald-700 tabular-nums">
                                {stats.loyaltyPoints} pts
                            </p>
                        </div>
                        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
                            <p className="text-xs font-medium text-slate-500">Member Lifetime Spend</p>
                            <p className="mt-2 text-2xl font-semibold text-slate-900 tabular-nums">
                                {formatMoney(stats.memberRevenue)}
                            </p>
                        </div>
                    </section>

                    <form
                        onSubmit={handleSearch}
                        className="flex flex-wrap items-center gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs"
                    >
                        <input
                            type="search"
                            value={search}
                            onChange={(event) => setSearch(event.target.value)}
                            placeholder="Search customer by name, phone, or email..."
                            aria-label="Search customers"
                            className="min-w-60 flex-1 rounded-xl border border-slate-300 px-3.5 py-2 text-xs text-slate-900"
                        />
                        <button
                            type="submit"
                            className="rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800"
                        >
                            Search
                        </button>
                        {search && (
                            <button
                                type="button"
                                onClick={() => {
                                    setSearch('');
                                    router.get('/customers');
                                }}
                                className="rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-600 hover:bg-slate-50"
                            >
                                Clear
                            </button>
                        )}
                    </form>

                    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xs">
                        {customers.data.length === 0 ? (
                            <div className="p-12 text-center">
                                <p className="text-sm font-medium text-slate-700">No customers found</p>
                                <p className="mt-1 text-xs text-slate-400">
                                    Add a customer here or directly from the POS Terminal during checkout.
                                </p>
                            </div>
                        ) : (
                            <div className="overflow-x-auto">
                                <table className="w-full text-left text-sm">
                                    <thead className="border-b border-slate-200 bg-slate-50/80 text-xs font-medium text-slate-500">
                                        <tr>
                                            <th className="px-5 py-3.5">Customer</th>
                                            <th className="px-5 py-3.5">Contact</th>
                                            <th className="px-5 py-3.5 text-right">Orders</th>
                                            <th className="px-5 py-3.5 text-right">Loyalty Points</th>
                                            <th className="px-5 py-3.5 text-right">Total Spent</th>
                                            <th className="px-5 py-3.5 text-right">Actions</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-100">
                                        {customers.data.map((customer) => (
                                            <tr key={customer.id} className="hover:bg-slate-50/70">
                                                <td className="px-5 py-3.5">
                                                    <p className="font-medium text-slate-900">{customer.name}</p>
                                                    {customer.notes && (
                                                        <p className="max-w-xs truncate text-xs text-slate-400">
                                                            {customer.notes}
                                                        </p>
                                                    )}
                                                </td>
                                                <td className="px-5 py-3.5 text-xs text-slate-600">
                                                    <div>{customer.phone ?? '—'}</div>
                                                    {customer.email && (
                                                        <div className="text-slate-400">{customer.email}</div>
                                                    )}
                                                </td>
                                                <td className="px-5 py-3.5 text-right text-xs text-slate-700 tabular-nums">
                                                    {customer.sales_count ?? 0}
                                                </td>
                                                <td className="px-5 py-3.5 text-right tabular-nums">
                                                    <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-800">
                                                        {customer.loyalty_points} pts
                                                    </span>
                                                </td>
                                                <td className="px-5 py-3.5 text-right font-semibold text-slate-900 tabular-nums">
                                                    {formatMoney(customer.total_spent)}
                                                </td>
                                                <td className="px-5 py-3.5 text-right">
                                                    <div className="inline-flex items-center gap-1.5">
                                                        <button
                                                            type="button"
                                                            onClick={() => setEditCustomer(customer)}
                                                            className="rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100"
                                                        >
                                                            Edit
                                                        </button>
                                                        {canDelete && (
                                                            <button
                                                                type="button"
                                                                onClick={() => setDeleteTarget(customer)}
                                                                className="rounded-lg border border-rose-200 px-2.5 py-1 text-xs font-medium text-rose-600 hover:bg-rose-50"
                                                            >
                                                                Delete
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
                        <Pagination paginator={customers} />
                    </div>
                </div>

                <Modal
                    open={createOpen}
                    onClose={() => setCreateOpen(false)}
                    title="New Customer"
                    subtitle="Enroll a shopper for loyalty points and receipt tracking"
                >
                    <Form
                        action="/customers"
                        method="post"
                        onSuccess={() => setCreateOpen(false)}
                        className="space-y-4"
                    >
                        {({ errors, processing }) => (
                            <>
                                <div>
                                    <label htmlFor="nc-name" className="block text-xs font-medium text-slate-700">
                                        Full Name *
                                    </label>
                                    <input
                                        id="nc-name"
                                        name="name"
                                        required
                                        autoFocus
                                        className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                                    />
                                    {errors.name && <p className="mt-1 text-xs text-rose-600">{errors.name}</p>}
                                </div>
                                <div className="grid gap-3 sm:grid-cols-2">
                                    <div>
                                        <label htmlFor="nc-phone" className="block text-xs font-medium text-slate-700">
                                            Phone
                                        </label>
                                        <input
                                            id="nc-phone"
                                            name="phone"
                                            className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                                        />
                                        {errors.phone && <p className="mt-1 text-xs text-rose-600">{errors.phone}</p>}
                                    </div>
                                    <div>
                                        <label htmlFor="nc-email" className="block text-xs font-medium text-slate-700">
                                            Email
                                        </label>
                                        <input
                                            id="nc-email"
                                            name="email"
                                            type="email"
                                            className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                                        />
                                        {errors.email && <p className="mt-1 text-xs text-rose-600">{errors.email}</p>}
                                    </div>
                                </div>
                                <div>
                                    <label htmlFor="nc-notes" className="block text-xs font-medium text-slate-700">
                                        Preferences / Notes
                                    </label>
                                    <input
                                        id="nc-notes"
                                        name="notes"
                                        className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                                    />
                                </div>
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
                                        {processing ? 'Saving...' : 'Create Customer'}
                                    </button>
                                </div>
                            </>
                        )}
                    </Form>
                </Modal>

                <Modal
                    open={editCustomer !== null}
                    onClose={() => setEditCustomer(null)}
                    title="Edit Customer"
                    subtitle={editCustomer?.name}
                >
                    {editCustomer && (
                        <Form
                            key={editCustomer.id}
                            action={`/customers/${editCustomer.id}`}
                            method="patch"
                            onSuccess={() => setEditCustomer(null)}
                            className="space-y-4"
                        >
                            {({ errors, processing }) => (
                                <>
                                    <div>
                                        <label htmlFor="ec-name" className="block text-xs font-medium text-slate-700">
                                            Full Name *
                                        </label>
                                        <input
                                            id="ec-name"
                                            name="name"
                                            defaultValue={editCustomer.name}
                                            required
                                            className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                                        />
                                        {errors.name && <p className="mt-1 text-xs text-rose-600">{errors.name}</p>}
                                    </div>
                                    <div className="grid gap-3 sm:grid-cols-2">
                                        <div>
                                            <label
                                                htmlFor="ec-phone"
                                                className="block text-xs font-medium text-slate-700"
                                            >
                                                Phone
                                            </label>
                                            <input
                                                id="ec-phone"
                                                name="phone"
                                                defaultValue={editCustomer.phone ?? ''}
                                                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                                            />
                                        </div>
                                        <div>
                                            <label
                                                htmlFor="ec-email"
                                                className="block text-xs font-medium text-slate-700"
                                            >
                                                Email
                                            </label>
                                            <input
                                                id="ec-email"
                                                name="email"
                                                type="email"
                                                defaultValue={editCustomer.email ?? ''}
                                                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                                            />
                                            {errors.email && (
                                                <p className="mt-1 text-xs text-rose-600">{errors.email}</p>
                                            )}
                                        </div>
                                    </div>
                                    <div>
                                        <label htmlFor="ec-notes" className="block text-xs font-medium text-slate-700">
                                            Notes
                                        </label>
                                        <input
                                            id="ec-notes"
                                            name="notes"
                                            defaultValue={editCustomer.notes ?? ''}
                                            className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                                        />
                                    </div>
                                    <div className="flex justify-end gap-2 pt-2">
                                        <button
                                            type="button"
                                            onClick={() => setEditCustomer(null)}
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
                    open={deleteTarget !== null}
                    onClose={() => setDeleteTarget(null)}
                    title="Remove Customer"
                    subtitle={
                        deleteTarget
                            ? `Delete "${deleteTarget.name}"? Existing sales receipts will be preserved as walk-in orders.`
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
                                    router.delete(`/customers/${deleteTarget.id}`, {
                                        onSuccess: () => setDeleteTarget(null),
                                    });
                                }}
                                className="rounded-xl bg-rose-600 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-500"
                            >
                                Delete Customer
                            </button>
                        </div>
                    )}
                </Modal>
            </AppLayout>
        </>
    );
}
