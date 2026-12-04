package stockadjustments

import (
	"errors"

	"go.laravel.com/auth"
	"go.laravel.com/inertia"
	"go.laravel.com/model"
	"go.laravel.com/validation"
	"go.laravel.com/validation/rule"
	"go.laravel.com/web"

	"app/actions"
	"app/models"
)

type StoreAdjustment struct {
	Kind           models.StockMovementKind `json:"kind"`
	QuantityChange int                      `json:"quantity_change"`
	Note           *string                  `json:"note"`
}

func (f *StoreAdjustment) Rules() validation.Rules {
	return validation.For(f,
		rule.Field(&f.Kind, rule.Required, rule.In(models.StockMovementRestock, models.StockMovementAdjustment)),
		rule.Field(&f.QuantityChange, rule.Required, rule.NotIn(0), rule.Between(-100000, 100000)),
		rule.Field(&f.Note, rule.Max(255)),
	)
}

func Store(r *web.Request) *web.Response {
	if err := auth.Authorize(r, models.ManageProducts()); err != nil {
		return web.Fail(err)
	}

	product, err := model.FromRoute[models.Product](r, "product")
	if err != nil {
		return web.Fail(err)
	}

	form, err := r.Validate[StoreAdjustment]()
	if err != nil {
		return web.Fail(err)
	}

	if form.Kind == models.StockMovementRestock && form.QuantityChange < 0 {
		return web.Invalid("quantity_change", "Restock quantity must be greater than zero.")
	}

	actor := models.CurrentUser(r)
	updated, err := actions.AdjustStock(r, product.ID, actor.ID, form.Kind, form.QuantityChange, form.Note)
	if errors.Is(err, actions.ErrInsufficientStock) {
		return web.Invalid("quantity_change", "Adjustment would reduce stock below zero.")
	}
	if err != nil {
		return web.Fail(err)
	}

	inertia.Flash(r, "toast", "Stock updated for "+updated.Name+".")

	return web.Back()
}
