package models

import (
	"context"
	"time"

	"go.laravel.com/auth"
	"go.laravel.com/numeric"
)

type Product struct {
	ID                int64           `json:"id"`
	CategoryID        *int64          `json:"category_id"`
	Name              string          `json:"name"`
	SKU               string          `json:"sku"`
	Barcode           *string         `json:"barcode"`
	Description       *string         `json:"description"`
	Price             numeric.Decimal `json:"price"`
	Cost              numeric.Decimal `json:"cost"`
	Stock             int             `json:"stock"`
	LowStockThreshold int             `json:"low_stock_threshold"`
	Unit              string          `json:"unit"`
	Active            bool            `json:"active"`
	CreatedAt         time.Time       `json:"created_at"`
	UpdatedAt         time.Time       `json:"updated_at"`

	Category       *Category       `json:"category,omitzero" model:"belongs_to"`
	StockMovements []StockMovement `json:"stock_movements,omitzero" model:"has_many"`
}

func ManageProducts() auth.Ability[User] {
	return func(_ context.Context, user *User) error {
		return auth.Allow(user.CanManageCatalog())
	}
}
