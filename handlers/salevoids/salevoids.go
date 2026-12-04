package salevoids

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

type StoreVoid struct {
	Reason string `json:"reason"`
}

func (f *StoreVoid) Rules() validation.Rules {
	return validation.For(f,
		rule.Field(&f.Reason, rule.Required, rule.Min(3), rule.Max(255)),
	)
}

func Store(r *web.Request) *web.Response {
	sale, err := model.FromRoute[models.Sale](r, "sale")
	if err != nil {
		return web.Fail(err)
	}

	if err := auth.Authorize(r, models.VoidSale(&sale)); err != nil {
		return web.Fail(err)
	}

	form, err := r.Validate[StoreVoid]()
	if err != nil {
		return web.Fail(err)
	}

	actor := models.CurrentUser(r)
	voided, err := actions.VoidSale(r, sale.ID, actor.ID, form.Reason)
	if errors.Is(err, actions.ErrAlreadyVoided) {
		return web.Invalid("reason", "This transaction has already been voided.")
	}
	if err != nil {
		return web.Fail(err)
	}

	inertia.Flash(r, "toast", "Transaction "+voided.ReceiptNumber+" voided and inventory restored.")

	return web.Back()
}
