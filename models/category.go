package models

import (
	"context"
	"time"

	"go.laravel.com/auth"
)

type Category struct {
	ID          int64     `json:"id"`
	Name        string    `json:"name"`
	Color       string    `json:"color"`
	Description *string   `json:"description"`
	CreatedAt   time.Time `json:"created_at"`
	UpdatedAt   time.Time `json:"updated_at"`

	Products      []Product `json:"products,omitzero" model:"has_many"`
	ProductsCount *int      `json:"products_count,omitzero" model:"count"`
}

func ManageCategories() auth.Ability[User] {
	return func(_ context.Context, user *User) error {
		return auth.Allow(user.CanManageCatalog())
	}
}
