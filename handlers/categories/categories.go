package categories

import (
	"go.laravel.com/auth"
	"go.laravel.com/db"
	"go.laravel.com/inertia"
	"go.laravel.com/model"
	"go.laravel.com/validation"
	"go.laravel.com/validation/rule"
	"go.laravel.com/web"

	"app/models"
)

type StoreCategory struct {
	Name        string  `json:"name"`
	Color       string  `json:"color"`
	Description *string `json:"description"`
}

func (f *StoreCategory) Rules() validation.Rules {
	return validation.For(f,
		rule.Field(&f.Name, rule.Required, rule.Max(100), model.Unique[models.Category]("name").IgnoreCase()),
		rule.Field(&f.Color, rule.Required, rule.HexColor),
		rule.Field(&f.Description, rule.Max(500)),
	)
}

type UpdateCategory struct {
	Name        string  `json:"name"`
	Color       string  `json:"color"`
	Description *string `json:"description"`
}

func (f *UpdateCategory) Rules(r *web.Request) (validation.Rules, error) {
	id, err := r.PathInt("category")
	if err != nil {
		return validation.Rules{}, err
	}

	return validation.For(f,
		rule.Field(&f.Name, rule.Required, rule.Max(100), model.Unique[models.Category]("name").IgnoreCase().Ignore(id)),
		rule.Field(&f.Color, rule.Required, rule.HexColor),
		rule.Field(&f.Description, rule.Max(500)),
	), nil
}

func Store(r *web.Request) *web.Response {
	if err := auth.Authorize(r, models.ManageCategories()); err != nil {
		return web.Fail(err)
	}

	form, err := r.Validate[StoreCategory]()
	if err != nil {
		return web.Fail(err)
	}

	category := models.Category{
		Name:        form.Name,
		Color:       form.Color,
		Description: form.Description,
	}
	if err := model.Create(r, &category); err != nil {
		return web.Fail(err)
	}

	inertia.Flash(r, "toast", "Category "+category.Name+" created.")

	return web.Back()
}

func Update(r *web.Request) *web.Response {
	if err := auth.Authorize(r, models.ManageCategories()); err != nil {
		return web.Fail(err)
	}

	category, err := model.FromRoute[models.Category](r, "category")
	if err != nil {
		return web.Fail(err)
	}

	form, err := r.Validate[UpdateCategory]()
	if err != nil {
		return web.Fail(err)
	}

	if err := model.Update(r, &category, db.Values{
		"name":        form.Name,
		"color":       form.Color,
		"description": form.Description,
	}); err != nil {
		return web.Fail(err)
	}

	inertia.Flash(r, "toast", "Category "+category.Name+" updated.")

	return web.Back()
}

func Destroy(r *web.Request) *web.Response {
	if err := auth.Authorize(r, models.ManageCategories()); err != nil {
		return web.Fail(err)
	}

	category, err := model.FromRoute[models.Category](r, "category")
	if err != nil {
		return web.Fail(err)
	}

	if err := model.Delete(r, &category); err != nil {
		return web.Fail(err)
	}

	inertia.Flash(r, "toast", "Category deleted.")

	return web.Back()
}
