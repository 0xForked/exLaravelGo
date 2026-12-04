package models

import (
	"context"
	"time"

	"go.laravel.com/auth"
	"go.laravel.com/numeric"
)

type PaymentMethod string

const (
	PaymentCash     PaymentMethod = "cash"
	PaymentCard     PaymentMethod = "card"
	PaymentQRIS     PaymentMethod = "qris"
	PaymentTransfer PaymentMethod = "transfer"
)

type SaleStatus string

const (
	SaleCompleted SaleStatus = "completed"
	SaleVoided    SaleStatus = "voided"
)

type Sale struct {
	ID             int64           `json:"id"`
	ReceiptNumber  string          `json:"receipt_number"`
	UserID         int64           `json:"user_id"`
	CustomerID     *int64          `json:"customer_id"`
	Subtotal       numeric.Decimal `json:"subtotal"`
	DiscountAmount numeric.Decimal `json:"discount_amount"`
	TaxRate        numeric.Decimal `json:"tax_rate"`
	TaxAmount      numeric.Decimal `json:"tax_amount"`
	Total          numeric.Decimal `json:"total"`
	PaidAmount     numeric.Decimal `json:"paid_amount"`
	ChangeAmount   numeric.Decimal `json:"change_amount"`
	PaymentMethod  PaymentMethod   `json:"payment_method"`
	Status         SaleStatus      `json:"status"`
	Notes          *string         `json:"notes"`
	VoidedAt       *time.Time      `json:"voided_at"`
	VoidedByID     *int64          `json:"voided_by_id"`
	VoidReason     *string         `json:"void_reason"`
	CreatedAt      time.Time       `json:"created_at"`
	UpdatedAt      time.Time       `json:"updated_at"`

	User       *User      `json:"user,omitzero" model:"belongs_to"`
	Customer   *Customer  `json:"customer,omitzero" model:"belongs_to"`
	VoidedBy   *User      `json:"voided_by,omitzero" model:"belongs_to,foreign_key=voided_by_id"`
	Items      []SaleItem `json:"items,omitzero" model:"has_many"`
	ItemsCount *int       `json:"items_count,omitzero" model:"count"`
}

type SaleItem struct {
	ID          int64           `json:"id"`
	SaleID      int64           `json:"sale_id"`
	ProductID   *int64          `json:"product_id"`
	ProductName string          `json:"product_name"`
	ProductSKU  string          `json:"product_sku"`
	UnitPrice   numeric.Decimal `json:"unit_price"`
	UnitCost    numeric.Decimal `json:"unit_cost"`
	Quantity    int             `json:"quantity"`
	LineTotal   numeric.Decimal `json:"line_total"`
	CreatedAt   time.Time       `json:"created_at"`
	UpdatedAt   time.Time       `json:"updated_at"`

	Sale    *Sale    `json:"sale,omitzero" model:"belongs_to"`
	Product *Product `json:"product,omitzero" model:"belongs_to"`
}

func VoidSale(sale *Sale) auth.Ability[User] {
	return func(_ context.Context, user *User) error {
		if !user.CanManageCatalog() {
			return auth.Deny("Only managers or administrators can void transactions.")
		}
		if sale.Status == SaleVoided {
			return auth.Deny("This transaction has already been voided.")
		}

		return nil
	}
}
