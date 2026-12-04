package customers

import (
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
	Search string `json:"search"`
}

type StoreCustomer struct {
	Name  string  `json:"name"`
	Email *string `json:"email" transform:"lowercase"`
	Phone *string `json:"phone"`
	Notes *string `json:"notes"`
}

func (f *StoreCustomer) Rules() validation.Rules {
	return validation.For(f,
		rule.Field(&f.Name, rule.Required, rule.Max(255)),
		rule.Field(&f.Email, rule.Email, rule.Max(255), model.Unique[models.Customer]("email")),
		rule.Field(&f.Phone, rule.Max(40)),
		rule.Field(&f.Notes, rule.Max(500)),
	)
}

type UpdateCustomer struct {
	Name  string  `json:"name"`
	Email *string `json:"email" transform:"lowercase"`
	Phone *string `json:"phone"`
	Notes *string `json:"notes"`
}

func (f *UpdateCustomer) Rules(r *web.Request) (validation.Rules, error) {
	id, err := r.PathInt("customer")
	if err != nil {
		return validation.Rules{}, err
	}

	return validation.For(f,
		rule.Field(&f.Name, rule.Required, rule.Max(255)),
		rule.Field(&f.Email, rule.Email, rule.Max(255), model.Unique[models.Customer]("email").Ignore(id)),
		rule.Field(&f.Phone, rule.Max(40)),
		rule.Field(&f.Notes, rule.Max(500)),
	), nil
}

func Index(r *web.Request) *web.Response {
	filters, err := r.Query[Filters]()
	if err != nil {
		return web.Fail(err)
	}

	query := model.Query[models.Customer]().WithCountQuery("sales", func(q *model.Builder[models.Sale]) *model.Builder[models.Sale] {
		return q.WhereEq("status", models.SaleCompleted)
	})

	if filters.Search != "" {
		pattern := "%" + filters.Search + "%"
		query = query.WhereGroup(func(q *model.Builder[models.Customer]) *model.Builder[models.Customer] {
			return q.WhereLike("name", pattern, false).
				OrWhereLike("email", pattern, false).
				OrWhereLike("phone", pattern, false)
		})
	}

	customers, err := query.OrderByDesc("total_spent").OrderBy("id").Paginate(r, r.Page(15))
	if err != nil {
		return web.Fail(err)
	}

	totalCustomers, err := model.Query[models.Customer]().Count(r)
	if err != nil {
		return web.Fail(err)
	}
	totalPoints, err := db.Table("customers").Sum[int64](r, "loyalty_points")
	if err != nil {
		return web.Fail(err)
	}
	memberRevenue, err := db.Table("customers").Sum[numeric.Decimal](r, "total_spent")
	if err != nil {
		return web.Fail(err)
	}

	return inertia.Render("Customers/Index", inertia.Props{
		"customers": customers.WithQueryString(),
		"filters":   filters,
		"stats": map[string]any{
			"total":         totalCustomers,
			"loyaltyPoints": totalPoints,
			"memberRevenue": memberRevenue.Round(2),
		},
	})
}

func Store(r *web.Request) *web.Response {
	form, err := r.Validate[StoreCustomer]()
	if err != nil {
		return web.Fail(err)
	}

	customer := models.Customer{
		Name:  form.Name,
		Email: form.Email,
		Phone: form.Phone,
		Notes: form.Notes,
	}
	if err := model.Create(r, &customer); err != nil {
		return web.Fail(err)
	}

	inertia.Flash(r, "toast", "Customer "+customer.Name+" added.")

	return web.Back()
}

func Update(r *web.Request) *web.Response {
	customer, err := model.FromRoute[models.Customer](r, "customer")
	if err != nil {
		return web.Fail(err)
	}

	form, err := r.Validate[UpdateCustomer]()
	if err != nil {
		return web.Fail(err)
	}

	if err := model.Update(r, &customer, db.Values{
		"name":  form.Name,
		"email": form.Email,
		"phone": form.Phone,
		"notes": form.Notes,
	}); err != nil {
		return web.Fail(err)
	}

	inertia.Flash(r, "toast", "Customer "+customer.Name+" updated.")

	return web.Back()
}

func Destroy(r *web.Request) *web.Response {
	if err := auth.Authorize(r, models.DeleteCustomer()); err != nil {
		return web.Fail(err)
	}

	customer, err := model.FromRoute[models.Customer](r, "customer")
	if err != nil {
		return web.Fail(err)
	}

	if err := model.Delete(r, &customer); err != nil {
		return web.Fail(err)
	}

	inertia.Flash(r, "toast", "Customer removed.")

	return web.Back()
}
