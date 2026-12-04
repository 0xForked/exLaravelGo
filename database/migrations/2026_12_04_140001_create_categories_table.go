package migrations

import (
	"context"

	"go.laravel.com/schema"
)

func createCategoriesTable(ctx context.Context) error {
	return schema.Create(ctx, "categories", func(table *schema.Blueprint) {
		table.ID()
		table.String("name").Unique()
		table.String("color").Length(32).Default("#0f172a")
		table.Text("description").Nullable()
		table.Timestamps()
	})
}
