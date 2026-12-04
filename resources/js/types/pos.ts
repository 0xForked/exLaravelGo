export type UserRole = 'admin' | 'manager' | 'cashier';

export type PaymentMethod = 'cash' | 'card' | 'qris' | 'transfer';

export type SaleStatus = 'completed' | 'voided';

export type StockMovementKind = 'initial' | 'sale' | 'void' | 'restock' | 'adjustment';

export interface AuthUser {
    id: number;
    name: string;
    email: string;
    role: UserRole;
    isAdmin: boolean;
    canManageCatalog: boolean;
}

export interface SharedProps {
    name: string;
    auth: {
        user: AuthUser | null;
    };
    status?: string | null;
    [key: string]: unknown;
}

export interface PaginationLink {
    url: string | null;
    label: string;
    page?: number;
    active: boolean;
}

export interface Paginator<T> {
    current_page: number;
    data: T[];
    first_page_url: string;
    from: number | null;
    last_page: number;
    last_page_url: string;
    links: PaginationLink[];
    next_page_url: string | null;
    path: string;
    per_page: number;
    prev_page_url: string | null;
    to: number | null;
    total: number;
}

export interface StaffUser {
    id: number;
    name: string;
    email: string;
    role: UserRole;
    active: boolean;
    created_at: string;
    updated_at: string;
    sales_count?: number;
}

export interface Category {
    id: number;
    name: string;
    color: string;
    description: string | null;
    created_at: string;
    updated_at: string;
    products_count?: number;
}

export interface Product {
    id: number;
    category_id: number | null;
    name: string;
    sku: string;
    barcode: string | null;
    description: string | null;
    price: string;
    cost: string;
    stock: number;
    low_stock_threshold: number;
    unit: string;
    active: boolean;
    created_at: string;
    updated_at: string;
    category?: Category;
}

export interface Customer {
    id: number;
    name: string;
    email: string | null;
    phone: string | null;
    notes: string | null;
    loyalty_points: number;
    total_spent: string;
    created_at: string;
    updated_at: string;
    sales_count?: number;
}

export interface SaleItem {
    id: number;
    sale_id: number;
    product_id: number | null;
    product_name: string;
    product_sku: string;
    unit_price: string;
    unit_cost: string;
    quantity: number;
    line_total: string;
}

export interface Sale {
    id: number;
    receipt_number: string;
    user_id: number;
    customer_id: number | null;
    subtotal: string;
    discount_amount: string;
    tax_rate: string;
    tax_amount: string;
    total: string;
    paid_amount: string;
    change_amount: string;
    payment_method: PaymentMethod;
    status: SaleStatus;
    notes: string | null;
    voided_at: string | null;
    voided_by_id: number | null;
    void_reason: string | null;
    created_at: string;
    updated_at: string;
    user?: StaffUser;
    customer?: Customer;
    voided_by?: StaffUser;
    items?: SaleItem[];
    items_count?: number;
}

export interface StockMovement {
    id: number;
    product_id: number;
    user_id: number | null;
    sale_id: number | null;
    kind: StockMovementKind;
    quantity_change: number;
    stock_after: number;
    note: string | null;
    created_at: string;
    product?: Product;
    user?: StaffUser;
}

const currencyFormatter = new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
});

export function formatMoney(value: string | number | null | undefined): string {
    const parsed = typeof value === 'number' ? value : Number.parseFloat(value ?? '0');
    return currencyFormatter.format(Number.isFinite(parsed) ? parsed : 0);
}

export function toAmount(value: string | number | null | undefined): number {
    const parsed = typeof value === 'number' ? value : Number.parseFloat(value ?? '0');
    return Number.isFinite(parsed) ? parsed : 0;
}

export function formatDateTime(iso: string | null | undefined): string {
    if (!iso) {
        return '—';
    }
    const date = new Date(iso);
    if (Number.isNaN(date.getTime())) {
        return iso;
    }
    return new Intl.DateTimeFormat('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
    }).format(date);
}

export function paymentMethodLabel(method: string): string {
    switch (method) {
        case 'cash':
            return 'Cash';
        case 'card':
            return 'Card';
        case 'qris':
            return 'QRIS';
        case 'transfer':
            return 'Bank Transfer';
        default:
            return method;
    }
}
