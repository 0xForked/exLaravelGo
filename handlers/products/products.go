package products

import (
	"context"

	"go.laravel.com/auth"
	"go.laravel.com/db"
	"go.laravel.com/inertia"
	"go.laravel.com/model"
	"go.laravel.com/numeric"
	"go.laravel.com/validation"
	"go.laravel.com/validation/rule"
	"go.laravel.com/web"

	"app/models"
)

type Filters struct {
	Search     string `json:"search"`
	CategoryID int64  `json:"category_id"`
	Stock      string `json:"stock"`
}

type StoreProduct struct {
	CategoryID        *int64          `json:"category_id"`
	Name              string          `json:"name"`
	SKU               string          `json:"sku" transform:"uppercase"`
	Barcode           *string         `json:"barcode"`
	Description       *string         `json:"description"`
	Price             numeric.Decimal `json:"price"`
	Cost              numeric.Decimal `json:"cost"`
	Stock             int             `json:"stock"`
	LowStockThreshold int             `json:"low_stock_threshold"`
	Unit              string          `json:"unit"`
	Active            bool            `json:"active"`
}

func (f *StoreProduct) Rules() validation.Rules {
	return validation.For(f,
		rule.Field(&f.CategoryID, model.Exists[models.Category]()),
		rule.Field(&f.Name, rule.Required, rule.Max(255)),
		rule.Field(&f.SKU, rule.Required, rule.Max(64), model.Unique[models.Product]("sku").IgnoreCase()),
		rule.Field(&f.Barcode, rule.Max(64)),
		rule.Field(&f.Description, rule.Max(1000)),
		rule.Field(&f.Price, rule.Required, rule.Min(0), rule.MultipleOf(0.01)),
		rule.Field(&f.Cost, rule.Min(0), rule.MultipleOf(0.01)),
		rule.Field(&f.Stock, rule.Min(0), rule.Max(1000000)),
		rule.Field(&f.LowStockThreshold, rule.Min(0), rule.Max(100000)),
		rule.Field(&f.Unit, rule.Required, rule.Max(32)),
	)
}

type UpdateProduct struct {
	CategoryID        *int64          `json:"category_id"`
	Name              string          `json:"name"`
	SKU               string          `json:"sku" transform:"uppercase"`
	Barcode           *string         `json:"barcode"`
	Description       *string         `json:"description"`
	Price             numeric.Decimal `json:"price"`
	Cost              numeric.Decimal `json:"cost"`
	LowStockThreshold int             `json:"low_stock_threshold"`
	Unit              string          `json:"unit"`
	Active            bool            `json:"active"`
}

func (f *UpdateProduct) Rules(r *web.Request) (validation.Rules, error) {
	id, err := r.PathInt("product")
	if err != nil {
		return validation.Rules{}, err
	}

	return validation.For(f,
		rule.Field(&f.CategoryID, model.Exists[models.Category]()),
		rule.Field(&f.Name, rule.Required, rule.Max(255)),
		rule.Field(&f.SKU, rule.Required, rule.Max(64), model.Unique[models.Product]("sku").IgnoreCase().Ignore(id)),
		rule.Field(&f.Barcode, rule.Max(64)),
		rule.Field(&f.Description, rule.Max(1000)),
		rule.Field(&f.Price, rule.Required, rule.Min(0), rule.MultipleOf(0.01)),
		rule.Field(&f.Cost, rule.Min(0), rule.MultipleOf(0.01)),
		rule.Field(&f.LowStockThreshold, rule.Min(0), rule.Max(100000)),
		rule.Field(&f.Unit, rule.Required, rule.Max(32)),
	), nil
}

func Index(r *web.Request) *web.Response {
	filters, err := r.Query[Filters]()
	if err != nil {
		return web.Fail(err)
	}

	query := model.Query[models.Product]().With("category")

	if filters.Search != "" {
		pattern := "%" + filters.Search + "%"
		query = query.WhereGroup(func(q *model.Builder[models.Product]) *model.Builder[models.Product] {
			return q.WhereLike("name", pattern, false).
				OrWhereLike("sku", pattern, false).
				OrWhereLike("barcode", pattern, false)
		})
	}
	if filters.CategoryID > 0 {
		query = query.WhereEq("category_id", filters.CategoryID)
	}
	switch filters.Stock {
	case "low":
		query = query.WhereGt("stock", 0).WhereColumn("stock", "<=", "low_stock_threshold")
	case "out":
		query = query.WhereLe("stock", 0)
	case "active":
		query = query.WhereEq("active", true)
	case "inactive":
		query = query.WhereEq("active", false)
	}

	products, err := query.OrderBy("name").OrderBy("id").Paginate(r, r.Page(15))
	if err != nil {
		return web.Fail(err)
	}

	categories, err := model.Query[models.Category]().WithCount("products").OrderBy("name").Get(r)
	if err != nil {
		return web.Fail(err)
	}

	movements, err := model.Query[models.StockMovement]().
		With("product", "user").
		Latest("created_at").
		Latest("id").
		Limit(12).
		Get(r)
	if err != nil {
		return web.Fail(err)
	}

	totalProducts, err := model.Query[models.Product]().Count(r)
	if err != nil {
		return web.Fail(err)
	}
	lowStockCount, err := model.Query[models.Product]().
		WhereEq("active", true).
		WhereGt("stock", 0).
		WhereColumn("stock", "<=", "low_stock_threshold").
		Count(r)
	if err != nil {
		return web.Fail(err)
	}
	outOfStockCount, err := model.Query[models.Product]().
		WhereEq("active", true).
		WhereLe("stock", 0).
		Count(r)
	if err != nil {
		return web.Fail(err)
	}
	inventoryValue, err := db.SelectOne[numeric.Decimal](
		r,
		"select coalesce(sum(price * stock), 0) from products where active = ?",
		true,
	)
	if err != nil {
		return web.Fail(err)
	}

	return inertia.Render("Products/Index", inertia.Props{
		"products":   products.WithQueryString(),
		"categories": categories,
		"movements":  movements,
		"filters":    filters,
		"stats": map[string]any{
			"total":          totalProducts,
			"lowStock":       lowStockCount,
			"outOfStock":     outOfStockCount,
			"inventoryValue": inventoryValue.Round(2),
		},
	})
}

func Store(r *web.Request) *web.Response {
	if err := auth.Authorize(r, models.ManageProducts()); err != nil {
		return web.Fail(err)
	}

	form, err := r.Validate[StoreProduct]()
	if err != nil {
		return web.Fail(err)
	}

	actor := models.CurrentUser(r)

	err = db.Transaction(r, func(ctx context.Context) error {
		product := models.Product{
			CategoryID:        form.CategoryID,
			Name:              form.Name,
			SKU:               form.SKU,
			Barcode:           form.Barcode,
			Description:       form.Description,
			Price:             form.Price.Round(2),
			Cost:              form.Cost.Round(2),
			Stock:             form.Stock,
			LowStockThreshold: form.LowStockThreshold,
			Unit:              form.Unit,
			Active:            form.Active,
		}
		if err := model.Create(ctx, &product); err != nil {
			return err
		}

		if form.Stock > 0 {
			note := "Initial inventory"
			movement := models.StockMovement{
				ProductID:      product.ID,
				UserID:         &actor.ID,
				Kind:           models.StockMovementInitial,
				QuantityChange: form.Stock,
				StockAfter:     form.Stock,
				Note:           &note,
			}
			if err := model.Create(ctx, &movement); err != nil {
				return err
			}
		}

		return nil
	})
	if err != nil {
		return web.Fail(err)
	}

	inertia.Flash(r, "toast", "Product "+form.Name+" added to catalog.")

	return web.Back()
}

func Update(r *web.Request) *web.Response {
	if err := auth.Authorize(r, models.ManageProducts()); err != nil {
		return web.Fail(err)
	}

	product, err := model.FromRoute[models.Product](r, "product")
	if err != nil {
		return web.Fail(err)
	}

	form, err := r.Validate[UpdateProduct]()
	if err != nil {
		return web.Fail(err)
	}

	if err := model.Update(r, &product, db.Values{
		"category_id":         form.CategoryID,
		"name":                form.Name,
		"sku":                 form.SKU,
		"barcode":             form.Barcode,
		"description":         form.Description,
		"price":               form.Price.Round(2),
		"cost":                form.Cost.Round(2),
		"low_stock_threshold": form.LowStockThreshold,
		"unit":                form.Unit,
		"active":              form.Active,
	}); err != nil {
		return web.Fail(err)
	}

	inertia.Flash(r, "toast", "Product "+product.Name+" updated.")

	return web.Back()
}

func Destroy(r *web.Request) *web.Response {
	if err := auth.Authorize(r, models.ManageProducts()); err != nil {
		return web.Fail(err)
	}

	product, err := model.FromRoute[models.Product](r, "product")
	if err != nil {
		return web.Fail(err)
	}

	if err := model.Delete(r, &product); err != nil {
		return web.Fail(err)
	}

	inertia.Flash(r, "toast", "Product removed from catalog.")

	return web.Back()
}
