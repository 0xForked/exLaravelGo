package users

import (
	"go.laravel.com/auth"
	"go.laravel.com/date"
	"go.laravel.com/db"
	"go.laravel.com/hash"
	"go.laravel.com/inertia"
	"go.laravel.com/model"
	"go.laravel.com/validation"
	"go.laravel.com/validation/rule"
	"go.laravel.com/web"

	"app/models"
)

type Filters struct {
	Search string `json:"search"`
	Role   string `json:"role"`
	Status string `json:"status"`
}

type StoreUser struct {
	Name     string          `json:"name"`
	Email    string          `json:"email" transform:"lowercase"`
	Password string          `json:"password"`
	Role     models.UserRole `json:"role"`
	Active   bool            `json:"active"`
}

func (f *StoreUser) Rules() validation.Rules {
	return validation.For(f,
		rule.Field(&f.Name, rule.Required, rule.Max(255)),
		rule.Field(&f.Email, rule.Required, rule.Email, rule.Max(255), model.Unique[models.User]("email")),
		rule.Field(&f.Password, rule.Required, rule.Min(8), hash.Password),
		rule.Field(&f.Role, rule.Required, rule.In(models.RoleAdmin, models.RoleManager, models.RoleCashier)),
	)
}

type UpdateUser struct {
	Name     string          `json:"name"`
	Email    string          `json:"email" transform:"lowercase"`
	Password *string         `json:"password"`
	Role     models.UserRole `json:"role"`
	Active   bool            `json:"active"`
}

func (f *UpdateUser) Rules(r *web.Request) (validation.Rules, error) {
	id, err := r.PathInt("user")
	if err != nil {
		return validation.Rules{}, err
	}

	return validation.For(f,
		rule.Field(&f.Name, rule.Required, rule.Max(255)),
		rule.Field(&f.Email, rule.Required, rule.Email, rule.Max(255), model.Unique[models.User]("email").Ignore(id)),
		rule.Field(&f.Password, rule.Min(8), hash.Password),
		rule.Field(&f.Role, rule.Required, rule.In(models.RoleAdmin, models.RoleManager, models.RoleCashier)),
	), nil
}

func Index(r *web.Request) *web.Response {
	if err := auth.Authorize(r, models.ManageUsers()); err != nil {
		return web.Fail(err)
	}

	filters, err := r.Query[Filters]()
	if err != nil {
		return web.Fail(err)
	}

	query := model.Query[models.User]().WithCount("sales")

	if filters.Search != "" {
		pattern := "%" + filters.Search + "%"
		query = query.WhereGroup(func(q *model.Builder[models.User]) *model.Builder[models.User] {
			return q.WhereLike("name", pattern, false).OrWhereLike("email", pattern, false)
		})
	}
	if filters.Role == string(models.RoleAdmin) || filters.Role == string(models.RoleManager) || filters.Role == string(models.RoleCashier) {
		query = query.WhereEq("role", filters.Role)
	}
	switch filters.Status {
	case "active":
		query = query.WhereEq("active", true)
	case "inactive":
		query = query.WhereEq("active", false)
	}

	users, err := query.OrderBy("id").Paginate(r, r.Page(15))
	if err != nil {
		return web.Fail(err)
	}

	totalStaff, err := model.Query[models.User]().Count(r)
	if err != nil {
		return web.Fail(err)
	}
	activeStaff, err := model.Query[models.User]().WhereEq("active", true).Count(r)
	if err != nil {
		return web.Fail(err)
	}
	adminsCount, err := model.Query[models.User]().WhereEq("role", models.RoleAdmin).Count(r)
	if err != nil {
		return web.Fail(err)
	}
	cashiersCount, err := model.Query[models.User]().WhereEq("role", models.RoleCashier).Count(r)
	if err != nil {
		return web.Fail(err)
	}

	return inertia.Render("Users/Index", inertia.Props{
		"users":   users.WithQueryString(),
		"filters": filters,
		"stats": map[string]any{
			"total":    totalStaff,
			"active":   activeStaff,
			"admins":   adminsCount,
			"cashiers": cashiersCount,
		},
	})
}

func Store(r *web.Request) *web.Response {
	if err := auth.Authorize(r, models.ManageUsers()); err != nil {
		return web.Fail(err)
	}

	form, err := r.Validate[StoreUser]()
	if err != nil {
		return web.Fail(err)
	}

	hashed, err := hash.Make(r, form.Password)
	if err != nil {
		return web.Fail(err)
	}

	now := date.Now(r)
	user := models.User{
		Name:            form.Name,
		Email:           form.Email,
		Password:        hashed,
		Role:            form.Role,
		Active:          form.Active,
		EmailVerifiedAt: &now,
	}
	if err := model.Create(r, &user); err != nil {
		return web.Fail(err)
	}

	inertia.Flash(r, "toast", "Staff member "+user.Name+" created.")

	return web.Back()
}

func Update(r *web.Request) *web.Response {
	if err := auth.Authorize(r, models.ManageUsers()); err != nil {
		return web.Fail(err)
	}

	target, err := model.FromRoute[models.User](r, "user")
	if err != nil {
		return web.Fail(err)
	}

	form, err := r.Validate[UpdateUser]()
	if err != nil {
		return web.Fail(err)
	}

	current := models.CurrentUser(r)
	if target.ID == current.ID {
		if !form.Active {
			return web.Invalid("active", "You cannot deactivate your own signed-in account.")
		}
		if form.Role != models.RoleAdmin {
			return web.Invalid("role", "You cannot remove administrator access from your own account.")
		}
	}

	updates := db.Values{
		"name":   form.Name,
		"email":  form.Email,
		"role":   form.Role,
		"active": form.Active,
	}

	if form.Password != nil && *form.Password != "" {
		hashed, err := hash.Make(r, *form.Password)
		if err != nil {
			return web.Fail(err)
		}
		updates["password"] = hashed
	}

	if err := model.Update(r, &target, updates); err != nil {
		return web.Fail(err)
	}

	inertia.Flash(r, "toast", "Staff member "+target.Name+" updated.")

	return web.Back()
}

func Destroy(r *web.Request) *web.Response {
	target, err := model.FromRoute[models.User](r, "user")
	if err != nil {
		return web.Fail(err)
	}

	if err := auth.Authorize(r, models.DeleteUser(&target)); err != nil {
		return web.Fail(err)
	}

	hasSales, err := model.Related[models.Sale](&target, "sales").Exists(r)
	if err != nil {
		return web.Fail(err)
	}
	if hasSales {
		return web.Invalid("user", "This staff member has recorded sales. Deactivate their account instead to preserve transaction history.")
	}

	if err := model.Delete(r, &target); err != nil {
		return web.Fail(err)
	}

	inertia.Flash(r, "toast", "Staff member removed.")

	return web.Back()
}
