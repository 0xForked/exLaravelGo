package migrations

import (
	"context"

	"go.laravel.com/schema"
)

func createProductsTable(ctx context.Context) error {
	return schema.Create(ctx, "products", func(table *schema.Blueprint) {
		table.ID()
		table.ForeignID("category_id").Nullable().Constrained().NullOnDelete()
		table.String("name")
		table.String("sku").Length(64).Unique()
		table.String("barcode").Length(64).Nullable().Index()
		table.Text("description").Nullable()
		table.Decimal("price", 12, 2)
		table.Decimal("cost", 12, 2).Default(0)
		table.Integer("stock").Default(0)
		table.Integer("low_stock_threshold").Default(5)
		table.String("unit").Length(32).Default("pcs")
		table.Boolean("active").Default(true)
		table.Timestamps()

		table.Index("category_id", "active")
	})
}
