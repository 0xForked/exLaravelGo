package migrations

import (
	"context"

	"go.laravel.com/schema"
)

func createCustomersTable(ctx context.Context) error {
	return schema.Create(ctx, "customers", func(table *schema.Blueprint) {
		table.ID()
		table.String("name")
		table.String("email").Nullable().Unique()
		table.String("phone").Length(40).Nullable().Index()
		table.Text("notes").Nullable()
		table.Integer("loyalty_points").Default(0)
		table.Decimal("total_spent", 12, 2).Default(0)
		table.Timestamps()
	})
}
