package models

import (
	"context"
	"time"

	"go.laravel.com/auth"
	"go.laravel.com/model"
)

type UserRole string

const (
	RoleAdmin   UserRole = "admin"
	RoleManager UserRole = "manager"
	RoleCashier UserRole = "cashier"
)

type User struct {
	ID              int64      `json:"id"`
	Name            string     `json:"name"`
	Email           string     `json:"email"`
	Role            UserRole   `json:"role"`
	Active          bool       `json:"active"`
	EmailVerifiedAt *time.Time `json:"email_verified_at"`
	Password        string     `json:"-"`
	RememberToken   *string    `json:"-"`
	CreatedAt       time.Time  `json:"created_at"`
	UpdatedAt       time.Time  `json:"updated_at"`

	Sales      []Sale `json:"sales,omitzero" model:"has_many"`
	SalesCount *int   `json:"sales_count,omitzero" model:"count"`
}

func (u *User) IsAdmin() bool {
	return u != nil && u.Role == RoleAdmin
}

func (u *User) CanManageCatalog() bool {
	return u != nil && (u.Role == RoleAdmin || u.Role == RoleManager)
}

func CurrentUser(ctx context.Context) *User {
	return auth.User[User](ctx)
}

type Users struct {
	auth.ModelUsers[User]
}

func (Users) Find(ctx context.Context, id string) (*User, error) {
	user, err := model.Query[User]().WhereEq("active", true).Find(ctx, id)

	return auth.Found(&user, err)
}

func ManageUsers() auth.Ability[User] {
	return func(_ context.Context, user *User) error {
		return auth.Allow(user.IsAdmin())
	}
}

func DeleteUser(target *User) auth.Ability[User] {
	return func(_ context.Context, user *User) error {
		if !user.IsAdmin() {
			return auth.Deny("Only administrators can remove staff accounts.")
		}
		if user.ID == target.ID {
			return auth.Deny("You cannot delete your own signed-in account.")
		}

		return nil
	}
}
