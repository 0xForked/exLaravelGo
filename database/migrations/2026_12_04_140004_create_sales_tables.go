package migrations

import (
	"context"

	"go.laravel.com/schema"
)

func createSalesTables(ctx context.Context) error {
	err := schema.Create(ctx, "sales", func(table *schema.Blueprint) {
		table.ID()
		table.String("receipt_number").Length(64).Unique()
		table.ForeignID("user_id").Constrained().RestrictOnDelete()
		table.ForeignID("customer_id").Nullable().Constrained().NullOnDelete()
		table.Decimal("subtotal", 12, 2)
		table.Decimal("discount_amount", 12, 2).Default(0)
		table.Decimal("tax_rate", 5, 2).Default(0)
		table.Decimal("tax_amount", 12, 2).Default(0)
		table.Decimal("total", 12, 2)
		table.Decimal("paid_amount", 12, 2)
		table.Decimal("change_amount", 12, 2).Default(0)
		table.String("payment_method").Length(32)
		table.String("status").Length(32).Default("completed")
		table.Text("notes").Nullable()
		table.Timestamp("voided_at").Nullable()
		table.ForeignID("voided_by_id").Nullable().References("users").NullOnDelete()
		table.String("void_reason").Nullable()
		table.Timestamps()

		table.Index("status", "created_at")
		table.Index("payment_method")
		table.Index("user_id")
	})
	if err != nil {
		return err
	}

	return schema.Create(ctx, "sale_items", func(table *schema.Blueprint) {
		table.ID()
		table.ForeignID("sale_id").Constrained().CascadeOnDelete()
		table.ForeignID("product_id").Nullable().Constrained().NullOnDelete()
		table.String("product_name")
		table.String("product_sku").Length(64)
		table.Decimal("unit_price", 12, 2)
		table.Decimal("unit_cost", 12, 2).Default(0)
		table.Integer("quantity")
		table.Decimal("line_total", 12, 2)
		table.Timestamps()

		table.Index("sale_id")
		table.Index("product_id")
	})
}
