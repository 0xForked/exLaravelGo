package models

import (
	"context"
	"time"

	"go.laravel.com/auth"
	"go.laravel.com/numeric"
)

type Customer struct {
	ID            int64           `json:"id"`
	Name          string          `json:"name"`
	Email         *string         `json:"email"`
	Phone         *string         `json:"phone"`
	Notes         *string         `json:"notes"`
	LoyaltyPoints int             `json:"loyalty_points" db:",default"`
	TotalSpent    numeric.Decimal `json:"total_spent" db:",default"`
	CreatedAt     time.Time       `json:"created_at"`
	UpdatedAt     time.Time       `json:"updated_at"`

	Sales      []Sale `json:"sales,omitzero" model:"has_many"`
	SalesCount *int   `json:"sales_count,omitzero" model:"count"`
}

func DeleteCustomer() auth.Ability[User] {
	return func(_ context.Context, user *User) error {
		return auth.Allow(user.CanManageCatalog())
	}
}
