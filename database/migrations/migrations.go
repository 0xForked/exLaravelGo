package migrations

import "go.laravel.com/db"

var All = []db.Migration{
	{Name: "0001_01_01_000000_create_users_table", Run: createUsersTable},
	{Name: "0001_01_01_000001_create_cache_table", Run: createCacheTable},
	{Name: "0001_01_01_000002_create_jobs_table", Run: createJobsTable},
	{Name: "2026_12_04_140000_add_pos_fields_to_users_table", Run: addPosFieldsToUsersTable},
	{Name: "2026_12_04_140001_create_categories_table", Run: createCategoriesTable},
	{Name: "2026_12_04_140002_create_products_table", Run: createProductsTable},
	{Name: "2026_12_04_140003_create_customers_table", Run: createCustomersTable},
	{Name: "2026_12_04_140004_create_sales_tables", Run: createSalesTables},
	{Name: "2026_12_04_140005_create_stock_movements_table", Run: createStockMovementsTable},
}
