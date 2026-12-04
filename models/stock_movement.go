package models

import "time"

type StockMovementKind string

const (
	StockMovementInitial    StockMovementKind = "initial"
	StockMovementSale       StockMovementKind = "sale"
	StockMovementVoid       StockMovementKind = "void"
	StockMovementRestock    StockMovementKind = "restock"
	StockMovementAdjustment StockMovementKind = "adjustment"
)

type StockMovement struct {
	ID             int64             `json:"id"`
	ProductID      int64             `json:"product_id"`
	UserID         *int64            `json:"user_id"`
	SaleID         *int64            `json:"sale_id"`
	Kind           StockMovementKind `json:"kind"`
	QuantityChange int               `json:"quantity_change"`
	StockAfter     int               `json:"stock_after"`
	Note           *string           `json:"note"`
	CreatedAt      time.Time         `json:"created_at"`
	UpdatedAt      time.Time         `json:"updated_at"`

	Product *Product `json:"product,omitzero" model:"belongs_to"`
	User    *User    `json:"user,omitzero" model:"belongs_to"`
	Sale    *Sale    `json:"sale,omitzero" model:"belongs_to"`
}
