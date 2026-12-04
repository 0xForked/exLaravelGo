package migrations

import (
	"context"

	"go.laravel.com/schema"
)

func createStockMovementsTable(ctx context.Context) error {
	return schema.Create(ctx, "stock_movements", func(table *schema.Blueprint) {
		table.ID()
		table.ForeignID("product_id").Constrained().CascadeOnDelete()
		table.ForeignID("user_id").Nullable().Constrained().NullOnDelete()
		table.ForeignID("sale_id").Nullable().Constrained().NullOnDelete()
		table.String("kind").Length(32)
		table.Integer("quantity_change")
		table.Integer("stock_after")
		table.String("note").Nullable()
		table.Timestamps()

		table.Index("product_id", "created_at")
	})
}
