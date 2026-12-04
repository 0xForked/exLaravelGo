package dashboard

import (
	"time"

	"go.laravel.com/date"
	"go.laravel.com/db"
	"go.laravel.com/inertia"
	"go.laravel.com/model"
	"go.laravel.com/numeric"
	"go.laravel.com/web"

	"app/models"
)

type DailyPoint struct {
	Date    string          `json:"date"`
	Label   string          `json:"label"`
	Revenue numeric.Decimal `json:"revenue"`
	Orders  int             `json:"orders"`
}

type TopProduct struct {
	ProductName string          `json:"product_name"`
	ProductSKU  string          `json:"product_sku"`
	UnitsSold   int64           `json:"units_sold"`
	Revenue     numeric.Decimal `json:"revenue"`
}

type PaymentSplit struct {
	Method  models.PaymentMethod `json:"method"`
	Orders  int64                `json:"orders"`
	Revenue numeric.Decimal      `json:"revenue"`
}

func Show(r *web.Request) *web.Response {
	now := date.Now(r).UTC()
	todayStart := time.Date(now.Year(), now.Month(), now.Day(), 0, 0, 0, 0, time.UTC)
	sevenDaysStart := todayStart.AddDate(0, 0, -6)

	todayRevenue, err := db.Table("sales").
		WhereEq("status", models.SaleCompleted).
		WhereGe("created_at", todayStart).
		Sum[numeric.Decimal](r, "total")
	if err != nil {
		return web.Fail(err)
	}

	todayOrders, err := model.Query[models.Sale]().
		WhereEq("status", models.SaleCompleted).
		WhereGe("created_at", todayStart).
		Count(r)
	if err != nil {
		return web.Fail(err)
	}

	todayProfit, err := db.SelectOne[numeric.Decimal](
		r,
		`select coalesce(sum((sale_items.unit_price - sale_items.unit_cost) * sale_items.quantity), 0)
		 from sale_items
		 join sales on sales.id = sale_items.sale_id
		 where sales.status = ? and sales.created_at >= ?`,
		models.SaleCompleted,
		todayStart,
	)
	if err != nil {
		return web.Fail(err)
	}

	totalRevenue, err := db.Table("sales").
		WhereEq("status", models.SaleCompleted).
		Sum[numeric.Decimal](r, "total")
	if err != nil {
		return web.Fail(err)
	}

	totalOrders, err := model.Query[models.Sale]().
		WhereEq("status", models.SaleCompleted).
		Count(r)
	if err != nil {
		return web.Fail(err)
	}

	activeProducts, err := model.Query[models.Product]().WhereEq("active", true).Count(r)
	if err != nil {
		return web.Fail(err)
	}

	totalCustomers, err := model.Query[models.Customer]().Count(r)
	if err != nil {
		return web.Fail(err)
	}

	lowStockProducts, err := model.Query[models.Product]().
		WhereEq("active", true).
		WhereColumn("stock", "<=", "low_stock_threshold").
		With("category").
		OrderBy("stock").
		OrderBy("name").
		Limit(8).
		Get(r)
	if err != nil {
		return web.Fail(err)
	}

	recentWindowSales, err := model.Query[models.Sale]().
		WhereEq("status", models.SaleCompleted).
		WhereGe("created_at", sevenDaysStart).
		Get(r)
	if err != nil {
		return web.Fail(err)
	}

	dailyMap := make(map[string]*DailyPoint, 7)
	dailySeries := make([]DailyPoint, 7)
	for i := range 7 {
		d := sevenDaysStart.AddDate(0, 0, i)
		key := d.Format("2006-01-02")
		dailySeries[i] = DailyPoint{
			Date:    key,
			Label:   d.Format("Mon"),
			Revenue: numeric.FromInt(0).Round(2),
			Orders:  0,
		}
		dailyMap[key] = &dailySeries[i]
	}
	for _, s := range recentWindowSales {
		key := s.CreatedAt.UTC().Format("2006-01-02")
		if bucket, ok := dailyMap[key]; ok {
			bucket.Revenue = bucket.Revenue.Add(s.Total).Round(2)
			bucket.Orders++
		}
	}

	topProducts, err := db.Select[TopProduct](
		r,
		`select sale_items.product_name,
		        sale_items.product_sku,
		        coalesce(sum(sale_items.quantity), 0) as units_sold,
		        coalesce(sum(sale_items.line_total), 0) as revenue
		 from sale_items
		 join sales on sales.id = sale_items.sale_id
		 where sales.status = ?
		 group by sale_items.product_name, sale_items.product_sku
		 order by units_sold desc, revenue desc
		 limit 5`,
		models.SaleCompleted,
	)
	if err != nil {
		return web.Fail(err)
	}

	paymentSplits, err := db.Select[PaymentSplit](
		r,
		`select payment_method as method,
		        count(*) as orders,
		        coalesce(sum(total), 0) as revenue
		 from sales
		 where status = ?
		 group by payment_method
		 order by revenue desc`,
		models.SaleCompleted,
	)
	if err != nil {
		return web.Fail(err)
	}

	recentSales, err := model.Query[models.Sale]().
		With("user", "customer").
		WithCount("items").
		Latest("created_at").
		Latest("id").
		Limit(8).
		Get(r)
	if err != nil {
		return web.Fail(err)
	}

	avgTicket := numeric.FromInt(0).Round(2)
	if todayOrders > 0 {
		avgTicket = todayRevenue.Div(numeric.FromInt(int64(todayOrders)), 2)
	}

	return inertia.Render("Dashboard/Show", inertia.Props{
		"stats": map[string]any{
			"todayRevenue":   todayRevenue.Round(2),
			"todayOrders":    todayOrders,
			"todayProfit":    todayProfit.Round(2),
			"avgTicket":      avgTicket,
			"totalRevenue":   totalRevenue.Round(2),
			"totalOrders":    totalOrders,
			"activeProducts": activeProducts,
			"totalCustomers": totalCustomers,
			"lowStockCount":  len(lowStockProducts),
		},
		"dailySeries":      dailySeries,
		"topProducts":      topProducts,
		"paymentSplits":    paymentSplits,
		"lowStockProducts": lowStockProducts,
		"recentSales":      recentSales,
	})
}
