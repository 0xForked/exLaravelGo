package migrations

import (
	"context"

	"go.laravel.com/schema"
)

func addPosFieldsToUsersTable(ctx context.Context) error {
	return schema.Alter(ctx, "users", func(table *schema.Blueprint) {
		table.String("role").Length(32).Default("cashier")
		table.Boolean("active").Default(true)
	})
}
