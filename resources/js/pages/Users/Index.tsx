import { Form, Head, router, usePage } from '@inertiajs/react';
import { useState } from 'react';
import type { FormEvent } from 'react';
import Modal from '@/components/Modal';
import Pagination from '@/components/Pagination';
import AppLayout from '@/layouts/AppLayout';
import { formatDateTime } from '@/types/pos';
import type { Paginator, SharedProps, StaffUser } from '@/types/pos';

interface UserFilters {
    search: string;
    role: string;
    status: string;
}

interface UserStats {
    total: number;
    active: number;
    admins: number;
    cashiers: number;
}

interface UsersIndexProps {
    users: Paginator<StaffUser>;
    filters: UserFilters;
    stats: UserStats;
    errors?: Record<string, string>;
}

export default function UsersIndex({ users, filters, stats, errors: pageErrors = {} }: UsersIndexProps) {
    const { auth } = usePage<SharedProps>().props;
    const currentUserId = auth?.user?.id;

    const [search, setSearch] = useState(filters.search ?? '');
    const [role, setRole] = useState(filters.role ?? '');
    const [status, setStatus] = useState(filters.status ?? '');

    const [createOpen, setCreateOpen] = useState(false);
    const [editTarget, setEditTarget] = useState<StaffUser | null>(null);
    const [deleteTarget, setDeleteTarget] = useState<StaffUser | null>(null);

    function applyFilters(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        router.get(
            '/users',
            {
                search: search || undefined,
                role: role || undefined,
                status: status || undefined,
            },
            { preserveState: true },
        );
    }

    return (
        <>
            <Head title="Users & Staff — EXLA POS" />
            <AppLayout
                title="Users & Staff Access"
                subtitle="Manage administrators, store managers, and register cashiers"
                actions={
                    <button
                        type="button"
                        onClick={() => setCreateOpen(true)}
                        className="rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800"
                    >
                        + Add Staff Member
                    </button>
                }
            >
                <div className="space-y-6">
                    {pageErrors.user && (
                        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-700">
                            {pageErrors.user}
                        </div>
                    )}

                    <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
                            <p className="text-xs font-medium text-slate-500">Total Staff</p>
                            <p className="mt-2 text-2xl font-semibold text-slate-900 tabular-nums">{stats.total}</p>
                        </div>
                        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
                            <p className="text-xs font-medium text-slate-500">Active Accounts</p>
                            <p className="mt-2 text-2xl font-semibold text-emerald-700 tabular-nums">{stats.active}</p>
                        </div>
                        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
                            <p className="text-xs font-medium text-slate-500">Administrators</p>
                            <p className="mt-2 text-2xl font-semibold text-slate-900 tabular-nums">{stats.admins}</p>
                        </div>
                        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
                            <p className="text-xs font-medium text-slate-500">Cashiers</p>
                            <p className="mt-2 text-2xl font-semibold text-slate-900 tabular-nums">{stats.cashiers}</p>
                        </div>
                    </section>

                    <form
                        onSubmit={applyFilters}
                        className="flex flex-wrap items-center gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs"
                    >
                        <input
                            type="search"
                            value={search}
                            onChange={(event) => setSearch(event.target.value)}
                            placeholder="Search staff by name or email..."
                            aria-label="Search staff"
                            className="min-w-56 flex-1 rounded-xl border border-slate-300 px-3.5 py-2 text-xs text-slate-900"
                        />
                        <select
                            value={role}
                            onChange={(event) => setRole(event.target.value)}
                            aria-label="Filter role"
                            className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-slate-800"
                        >
                            <option value="">All Roles</option>
                            <option value="admin">Admin</option>
                            <option value="manager">Manager</option>
                            <option value="cashier">Cashier</option>
                        </select>
                        <select
                            value={status}
                            onChange={(event) => setStatus(event.target.value)}
                            aria-label="Filter status"
                            className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-slate-800"
                        >
                            <option value="">All Statuses</option>
                            <option value="active">Active</option>
                            <option value="inactive">Inactive</option>
                        </select>
                        <button
                            type="submit"
                            className="rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800"
                        >
                            Filter
                        </button>
                        {(search || role || status) && (
                            <button
                                type="button"
                                onClick={() => {
                                    setSearch('');
                                    setRole('');
                                    setStatus('');
                                    router.get('/users');
                                }}
                                className="rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-600 hover:bg-slate-50"
                            >
                                Reset
                            </button>
                        )}
                    </form>

                    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xs">
                        <div className="overflow-x-auto">
                            <table className="w-full text-left text-sm">
                                <thead className="border-b border-slate-200 bg-slate-50/80 text-xs font-medium text-slate-500">
                                    <tr>
                                        <th className="px-5 py-3.5">Staff Member</th>
                                        <th className="px-5 py-3.5">Role</th>
                                        <th className="px-5 py-3.5">Status</th>
                                        <th className="px-5 py-3.5 text-right">Sales Ring-ups</th>
                                        <th className="px-5 py-3.5">Joined</th>
                                        <th className="px-5 py-3.5 text-right">Actions</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100">
                                    {users.data.map((member) => {
                                        const isSelf = member.id === currentUserId;
                                        return (
                                            <tr key={member.id} className="hover:bg-slate-50/70">
                                                <td className="px-5 py-3.5">
                                                    <div className="flex items-center gap-2">
                                                        <p className="font-medium text-slate-900">{member.name}</p>
                                                        {isSelf && (
                                                            <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold text-slate-600">
                                                                You
                                                            </span>
                                                        )}
                                                    </div>
                                                    <p className="text-xs text-slate-500">{member.email}</p>
                                                </td>
                                                <td className="px-5 py-3.5">
                                                    <span
                                                        className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-semibold uppercase ${
                                                            member.role === 'admin'
                                                                ? 'bg-slate-900 text-white'
                                                                : member.role === 'manager'
                                                                  ? 'bg-sky-100 text-sky-800'
                                                                  : 'bg-slate-100 text-slate-700'
                                                        }`}
                                                    >
                                                        {member.role}
                                                    </span>
                                                </td>
                                                <td className="px-5 py-3.5">
                                                    <span
                                                        className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                                                            member.active
                                                                ? 'bg-emerald-100 text-emerald-800'
                                                                : 'bg-rose-100 text-rose-700'
                                                        }`}
                                                    >
                                                        {member.active ? 'Active' : 'Suspended'}
                                                    </span>
                                                </td>
                                                <td className="px-5 py-3.5 text-right text-xs text-slate-700 tabular-nums">
                                                    {member.sales_count ?? 0}
                                                </td>
                                                <td className="px-5 py-3.5 text-xs text-slate-500">
                                                    {formatDateTime(member.created_at)}
                                                </td>
                                                <td className="px-5 py-3.5 text-right">
                                                    <div className="inline-flex items-center gap-1.5">
                                                        <button
                                                            type="button"
                                                            onClick={() => setEditTarget(member)}
                                                            className="rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100"
                                                        >
                                                            Edit
                                                        </button>
                                                        {!isSelf && (
                                                            <button
                                                                type="button"
                                                                onClick={() => setDeleteTarget(member)}
                                                                className="rounded-lg border border-rose-200 px-2.5 py-1 text-xs font-medium text-rose-600 hover:bg-rose-50"
                                                            >
                                                                Delete
                                                            </button>
                                                        )}
                                                    </div>
                                                </td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                        </div>
                        <Pagination paginator={users} />
                    </div>
                </div>

                <Modal
                    open={createOpen}
                    onClose={() => setCreateOpen(false)}
                    title="Add Staff Member"
                    subtitle="Create a register cashier, store manager, or administrator"
                >
                    <Form action="/users" method="post" onSuccess={() => setCreateOpen(false)} className="space-y-4">
                        {({ errors, processing }) => (
                            <>
                                <div>
                                    <label htmlFor="nu-name" className="block text-xs font-medium text-slate-700">
                                        Full Name *
                                    </label>
                                    <input
                                        id="nu-name"
                                        name="name"
                                        required
                                        autoFocus
                                        className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                                    />
                                    {errors.name && <p className="mt-1 text-xs text-rose-600">{errors.name}</p>}
                                </div>
                                <div>
                                    <label htmlFor="nu-email" className="block text-xs font-medium text-slate-700">
                                        Email Address *
                                    </label>
                                    <input
                                        id="nu-email"
                                        name="email"
                                        type="email"
                                        required
                                        className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                                    />
                                    {errors.email && <p className="mt-1 text-xs text-rose-600">{errors.email}</p>}
                                </div>
                                <div className="grid gap-3 sm:grid-cols-2">
                                    <div>
                                        <label htmlFor="nu-role" className="block text-xs font-medium text-slate-700">
                                            Role *
                                        </label>
                                        <select
                                            id="nu-role"
                                            name="role"
                                            defaultValue="cashier"
                                            className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
                                        >
                                            <option value="cashier">Cashier (POS & Customers)</option>
                                            <option value="manager">Manager (+ Catalog & Voids)</option>
                                            <option value="admin">Admin (+ Staff Management)</option>
                                        </select>
                                        {errors.role && <p className="mt-1 text-xs text-rose-600">{errors.role}</p>}
                                    </div>
                                    <div>
                                        <label htmlFor="nu-pass" className="block text-xs font-medium text-slate-700">
                                            Password (min 8 chars) *
                                        </label>
                                        <input
                                            id="nu-pass"
                                            name="password"
                                            type="password"
                                            minLength={8}
                                            required
                                            className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                                        />
                                        {errors.password && (
                                            <p className="mt-1 text-xs text-rose-600">{errors.password}</p>
                                        )}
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
                                    Account active (allowed to sign in)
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
                                        {processing ? 'Creating...' : 'Create Staff Account'}
                                    </button>
                                </div>
                            </>
                        )}
                    </Form>
                </Modal>

                <Modal
                    open={editTarget !== null}
                    onClose={() => setEditTarget(null)}
                    title="Edit Staff Account"
                    subtitle={editTarget?.email}
                >
                    {editTarget && (
                        <Form
                            key={editTarget.id}
                            action={`/users/${editTarget.id}`}
                            method="patch"
                            onSuccess={() => setEditTarget(null)}
                            className="space-y-4"
                        >
                            {({ errors, processing }) => (
                                <>
                                    <div>
                                        <label htmlFor="eu-name" className="block text-xs font-medium text-slate-700">
                                            Full Name *
                                        </label>
                                        <input
                                            id="eu-name"
                                            name="name"
                                            defaultValue={editTarget.name}
                                            required
                                            className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                                        />
                                        {errors.name && <p className="mt-1 text-xs text-rose-600">{errors.name}</p>}
                                    </div>
                                    <div>
                                        <label htmlFor="eu-email" className="block text-xs font-medium text-slate-700">
                                            Email Address *
                                        </label>
                                        <input
                                            id="eu-email"
                                            name="email"
                                            type="email"
                                            defaultValue={editTarget.email}
                                            required
                                            className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                                        />
                                        {errors.email && <p className="mt-1 text-xs text-rose-600">{errors.email}</p>}
                                    </div>
                                    <div className="grid gap-3 sm:grid-cols-2">
                                        <div>
                                            <label
                                                htmlFor="eu-role"
                                                className="block text-xs font-medium text-slate-700"
                                            >
                                                Role *
                                            </label>
                                            <select
                                                id="eu-role"
                                                name="role"
                                                defaultValue={editTarget.role}
                                                className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
                                            >
                                                <option value="cashier">Cashier</option>
                                                <option value="manager">Manager</option>
                                                <option value="admin">Admin</option>
                                            </select>
                                            {errors.role && <p className="mt-1 text-xs text-rose-600">{errors.role}</p>}
                                        </div>
                                        <div>
                                            <label
                                                htmlFor="eu-pass"
                                                className="block text-xs font-medium text-slate-700"
                                            >
                                                New Password (leave blank to keep)
                                            </label>
                                            <input
                                                id="eu-pass"
                                                name="password"
                                                type="password"
                                                placeholder="••••••••"
                                                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                                            />
                                            {errors.password && (
                                                <p className="mt-1 text-xs text-rose-600">{errors.password}</p>
                                            )}
                                        </div>
                                    </div>
                                    <div>
                                        <label className="flex items-center gap-2 text-xs font-medium text-slate-700">
                                            <input
                                                type="checkbox"
                                                name="active"
                                                value="1"
                                                defaultChecked={editTarget.active}
                                                className="size-4 rounded border-slate-300"
                                            />
                                            Account active (allowed to sign in)
                                        </label>
                                        {errors.active && <p className="mt-1 text-xs text-rose-600">{errors.active}</p>}
                                    </div>
                                    <div className="flex justify-end gap-2 pt-2">
                                        <button
                                            type="button"
                                            onClick={() => setEditTarget(null)}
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
                    title="Delete Staff Account"
                    subtitle={
                        deleteTarget
                            ? `Permanently delete "${deleteTarget.name}"? (Staff with recorded sales must be suspended instead.)`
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
                                    router.delete(`/users/${deleteTarget.id}`, {
                                        onSuccess: () => setDeleteTarget(null),
                                        onError: () => setDeleteTarget(null),
                                    });
                                }}
                                className="rounded-xl bg-rose-600 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-500"
                            >
                                Delete Account
                            </button>
                        </div>
                    )}
                </Modal>
            </AppLayout>
        </>
    );
}
