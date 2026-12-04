package actions

import (
	"context"
	"errors"
	"fmt"

	"go.laravel.com/db"
	"go.laravel.com/model"

	"app/models"
)

var ErrInsufficientStock = errors.New("insufficient product stock")

func AdjustStock(
	ctx context.Context,
	productID int64,
	actorID int64,
	kind models.StockMovementKind,
	delta int,
	note *string,
) (*models.Product, error) {
	return db.TransactionValue(ctx, func(ctx context.Context) (*models.Product, error) {
		product, err := model.Query[models.Product]().
			WhereEq("id", productID).
			LockForUpdate().
			First(ctx)
		if err != nil {
			return nil, fmt.Errorf("load product for stock adjustment: %w", err)
		}

		nextStock := product.Stock + delta
		if nextStock < 0 {
			return nil, ErrInsufficientStock
		}

		if err := model.Update(ctx, &product, db.Values{"stock": nextStock}); err != nil {
			return nil, fmt.Errorf("update product stock: %w", err)
		}

		movement := models.StockMovement{
			ProductID:      product.ID,
			UserID:         &actorID,
			Kind:           kind,
			QuantityChange: delta,
			StockAfter:     nextStock,
			Note:           note,
		}
		if err := model.Create(ctx, &movement); err != nil {
			return nil, fmt.Errorf("record stock movement: %w", err)
		}

		return &product, nil
	})
}
