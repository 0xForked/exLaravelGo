package sales

import (
	"errors"
	"fmt"
	"time"

	"go.laravel.com/db"
	"go.laravel.com/inertia"
	"go.laravel.com/model"
	"go.laravel.com/numeric"
	"go.laravel.com/validation"
	"go.laravel.com/validation/rule"
	"go.laravel.com/web"

	"app/actions"
	"app/models"
)

type TerminalQuery struct {
	Receipt int64 `json:"receipt"`
}

type CartItemForm struct {
	ProductID int64 `json:"product_id"`
	Quantity  int   `json:"quantity"`
}

func (i *CartItemForm) Rules() validation.Rules {
	return validation.For(i,
		rule.Field(&i.ProductID, rule.Required, model.Exists[models.Product]()),
		rule.Field(&i.Quantity, rule.Required, rule.Between(1, 9999)),
	)
}

type StoreSale struct {
	CustomerID     *int64               `json:"customer_id"`
	Items          []CartItemForm       `json:"items"`
	DiscountAmount numeric.Decimal      `json:"discount_amount"`
	TaxRate        numeric.Decimal      `json:"tax_rate"`
	PaymentMethod  models.PaymentMethod `json:"payment_method"`
	PaidAmount     numeric.Decimal      `json:"paid_amount"`
	Notes          *string              `json:"notes"`
}

func (f *StoreSale) Rules() validation.Rules {
	return validation.For(f,
		rule.Field(&f.CustomerID, model.Exists[models.Customer]()),
		rule.Field(&f.Items, rule.Required, rule.Min(1), rule.Max(100)),
		rule.Field(&f.DiscountAmount, rule.Min(0), rule.MultipleOf(0.01)),
		rule.Field(&f.TaxRate, rule.Min(0), rule.Max(100), rule.MultipleOf(0.01)),
		rule.Field(&f.PaymentMethod, rule.Required, rule.In(
			models.PaymentCash,
			models.PaymentCard,
			models.PaymentQRIS,
			models.PaymentTransfer,
		)),
		rule.Field(&f.PaidAmount, rule.Min(0), rule.MultipleOf(0.01)),
		rule.Field(&f.Notes, rule.Max(500)),
	)
}

type Filters struct {
	Search        string `json:"search"`
	Status        string `json:"status"`
	PaymentMethod string `json:"payment_method"`
	DateFrom      string `json:"date_from"`
	DateTo        string `json:"date_to"`
}

func Create(r *web.Request) *web.Response {
	q, err := r.Query[TerminalQuery]()
	if err != nil {
		return web.Fail(err)
	}

	categories, err := model.Query[models.Category]().OrderBy("name").Get(r)
	if err != nil {
		return web.Fail(err)
	}

	products, err := model.Query[models.Product]().
		WhereEq("active", true).
		With("category").
		OrderBy("name").
		OrderBy("id").
		Get(r)
	if err != nil {
		return web.Fail(err)
	}

	customers, err := model.Query[models.Customer]().
		OrderBy("name").
		Limit(200).
		Get(r)
	if err != nil {
		return web.Fail(err)
	}

	var recentReceipt *models.Sale
	if q.Receipt > 0 {
		found, err := model.Query[models.Sale]().
			With("items", "user", "customer").
			Find(r, q.Receipt)
		if err == nil {
			recentReceipt = &found
		}
	}

	return inertia.Render("POS/Terminal", inertia.Props{
		"categories":     categories,
		"products":       products,
		"customers":      customers,
		"defaultTaxRate": "8.00",
		"recentReceipt":  recentReceipt,
	})
}

func Store(r *web.Request) *web.Response {
	form, err := r.Validate[StoreSale]()
	if err != nil {
		return web.Fail(err)
	}

	items := make([]actions.CheckoutItemInput, len(form.Items))
	for idx, item := range form.Items {
		items[idx] = actions.CheckoutItemInput{
			ProductID: item.ProductID,
			Quantity:  item.Quantity,
		}
	}

	cashier := models.CurrentUser(r)
	sale, err := actions.CheckoutSale(r, cashier.ID, actions.CheckoutInput{
		CustomerID:     form.CustomerID,
		Items:          items,
		DiscountAmount: form.DiscountAmount,
		TaxRate:        form.TaxRate,
		PaymentMethod:  form.PaymentMethod,
		PaidAmount:     form.PaidAmount,
		Notes:          form.Notes,
	})
	if err != nil {
		if stockErr, ok := errors.AsType[*actions.InsufficientStockError](err); ok {
			return web.Invalid("items", stockErr.Error())
		}
		if unavailErr, ok := errors.AsType[*actions.ProductUnavailableError](err); ok {
			return web.Invalid("items", unavailErr.Error())
		}
		if errors.Is(err, actions.ErrDiscountExceedsSubtotal) {
			return web.Invalid("discount_amount", "Discount cannot exceed the cart subtotal.")
		}
		if errors.Is(err, actions.ErrUnderpaid) {
			return web.Invalid("paid_amount", "Cash tendered must be at least the order total.")
		}

		return web.Fail(err)
	}

	inertia.Flash(r, "toast", "Sale "+sale.ReceiptNumber+" completed.")

	return web.Redirect(fmt.Sprintf("/pos?receipt=%d", sale.ID))
}

func Index(r *web.Request) *web.Response {
	filters, err := r.Query[Filters]()
	if err != nil {
		return web.Fail(err)
	}

	query := model.Query[models.Sale]().With("user", "customer", "voided_by", "items")

	if filters.Search != "" {
		pattern := "%" + filters.Search + "%"
		query = query.WhereLike("receipt_number", pattern, false)
	}
	if filters.Status == string(models.SaleCompleted) || filters.Status == string(models.SaleVoided) {
		query = query.WhereEq("status", filters.Status)
	}
	switch models.PaymentMethod(filters.PaymentMethod) {
	case models.PaymentCash, models.PaymentCard, models.PaymentQRIS, models.PaymentTransfer:
		query = query.WhereEq("payment_method", filters.PaymentMethod)
	}
	if filters.DateFrom != "" {
		if fromDate, err := time.Parse("2006-01-02", filters.DateFrom); err == nil {
			query = query.WhereGe("created_at", fromDate.UTC())
		}
	}
	if filters.DateTo != "" {
		if toDate, err := time.Parse("2006-01-02", filters.DateTo); err == nil {
			query = query.WhereLt("created_at", toDate.UTC().AddDate(0, 0, 1))
		}
	}

	salesList, err := query.Latest("created_at").Latest("id").Paginate(r, r.Page(15))
	if err != nil {
		return web.Fail(err)
	}

	completedCount, err := model.Query[models.Sale]().WhereEq("status", models.SaleCompleted).Count(r)
	if err != nil {
		return web.Fail(err)
	}
	voidedCount, err := model.Query[models.Sale]().WhereEq("status", models.SaleVoided).Count(r)
	if err != nil {
		return web.Fail(err)
	}
	netRevenue, err := db.Table("sales").WhereEq("status", models.SaleCompleted).Sum[numeric.Decimal](r, "total")
	if err != nil {
		return web.Fail(err)
	}
	todayRevenue, err := db.Table("sales").
		WhereEq("status", models.SaleCompleted).
		WhereToday("created_at").
		Sum[numeric.Decimal](r, "total")
	if err != nil {
		return web.Fail(err)
	}

	return inertia.Render("Transactions/Index", inertia.Props{
		"sales":   salesList.WithQueryString(),
		"filters": filters,
		"stats": map[string]any{
			"completedCount": completedCount,
			"voidedCount":    voidedCount,
			"netRevenue":     netRevenue.Round(2),
			"todayRevenue":   todayRevenue.Round(2),
		},
	})
}

func Show(r *web.Request) *web.Response {
	sale, err := model.Query[models.Sale]().
		With("items", "user", "customer", "voided_by").
		FromRoute(r, "sale")
	if err != nil {
		return web.Fail(err)
	}

	return inertia.Render("Transactions/Show", inertia.Props{
		"sale": sale,
	})
}
