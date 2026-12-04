package actions

import (
	"cmp"
	"context"
	"crypto/rand"
	"errors"
	"fmt"
	"slices"
	"strings"

	"go.laravel.com/date"
	"go.laravel.com/db"
	"go.laravel.com/model"
	"go.laravel.com/numeric"

	"app/models"
)

var (
	ErrEmptyCart               = errors.New("cart cannot be empty")
	ErrDiscountExceedsSubtotal = errors.New("discount cannot exceed subtotal")
	ErrUnderpaid               = errors.New("paid amount is less than total due")
	ErrAlreadyVoided           = errors.New("sale is already voided")
)

type InsufficientStockError struct {
	ProductName string
	Available   int
	Requested   int
}

func (e *InsufficientStockError) Error() string {
	return fmt.Sprintf("only %d left in stock for %s (requested %d)", e.Available, e.ProductName, e.Requested)
}

type ProductUnavailableError struct {
	ProductName string
}

func (e *ProductUnavailableError) Error() string {
	return fmt.Sprintf("%s is currently inactive", e.ProductName)
}

type CheckoutItemInput struct {
	ProductID int64
	Quantity  int
}

type CheckoutInput struct {
	CustomerID     *int64
	Items          []CheckoutItemInput
	DiscountAmount numeric.Decimal
	TaxRate        numeric.Decimal
	PaymentMethod  models.PaymentMethod
	PaidAmount     numeric.Decimal
	Notes          *string
}

func CheckoutSale(ctx context.Context, cashierID int64, input CheckoutInput) (*models.Sale, error) {
	if len(input.Items) == 0 {
		return nil, ErrEmptyCart
	}

	mergedQty := make(map[int64]int, len(input.Items))
	productIDs := make([]int64, 0, len(input.Items))
	for _, item := range input.Items {
		if _, exists := mergedQty[item.ProductID]; !exists {
			productIDs = append(productIDs, item.ProductID)
		}
		mergedQty[item.ProductID] += item.Quantity
	}
	slices.Sort(productIDs)

	sale, err := db.TransactionValue(ctx, func(ctx context.Context) (*models.Sale, error) {
		productsByID := make(map[int64]models.Product, len(productIDs))
		subtotal := numeric.FromInt(0).Round(2)

		for _, pid := range productIDs {
			product, err := model.Query[models.Product]().
				WhereEq("id", pid).
				LockForUpdate().
				First(ctx)
			if err != nil {
				return nil, fmt.Errorf("lock product %d: %w", pid, err)
			}
			if !product.Active {
				return nil, &ProductUnavailableError{ProductName: product.Name}
			}

			qty := mergedQty[pid]
			if product.Stock < qty {
				return nil, &InsufficientStockError{
					ProductName: product.Name,
					Available:   product.Stock,
					Requested:   qty,
				}
			}

			lineTotal := product.Price.Mul(numeric.FromInt(int64(qty))).Round(2)
			subtotal = subtotal.Add(lineTotal).Round(2)
			productsByID[pid] = product
		}

		discount := input.DiscountAmount.Round(2)
		if discount.Cmp(subtotal) > 0 {
			return nil, ErrDiscountExceedsSubtotal
		}

		taxable := subtotal.Sub(discount).Round(2)
		taxRate := input.TaxRate.Round(2)
		taxAmount := taxable.Mul(taxRate).Div(numeric.FromInt(100), 2)
		total := taxable.Add(taxAmount).Round(2)

		var paid, change numeric.Decimal
		if input.PaymentMethod == models.PaymentCash {
			paid = input.PaidAmount.Round(2)
			if paid.Cmp(total) < 0 {
				return nil, ErrUnderpaid
			}
			change = paid.Sub(total).Round(2)
		} else {
			paid = total
			change = numeric.FromInt(0).Round(2)
		}

		now := date.Now(ctx)
		receiptNumber := fmt.Sprintf("POS-%s-%s", now.UTC().Format("20060102"), randomCode(6))

		sale := models.Sale{
			ReceiptNumber:  receiptNumber,
			UserID:         cashierID,
			CustomerID:     input.CustomerID,
			Subtotal:       subtotal,
			DiscountAmount: discount,
			TaxRate:        taxRate,
			TaxAmount:      taxAmount,
			Total:          total,
			PaidAmount:     paid,
			ChangeAmount:   change,
			PaymentMethod:  input.PaymentMethod,
			Status:         models.SaleCompleted,
			Notes:          input.Notes,
		}
		if err := model.Create(ctx, &sale); err != nil {
			return nil, fmt.Errorf("create sale: %w", err)
		}

		items := make([]models.SaleItem, 0, len(productIDs))
		for _, pid := range productIDs {
			product := productsByID[pid]
			qty := mergedQty[pid]
			lineTotal := product.Price.Mul(numeric.FromInt(int64(qty))).Round(2)
			pidCopy := product.ID

			items = append(items, models.SaleItem{
				SaleID:      sale.ID,
				ProductID:   &pidCopy,
				ProductName: product.Name,
				ProductSKU:  product.SKU,
				UnitPrice:   product.Price.Round(2),
				UnitCost:    product.Cost.Round(2),
				Quantity:    qty,
				LineTotal:   lineTotal,
			})

			nextStock := product.Stock - qty
			if err := model.Update(ctx, &product, db.Values{"stock": nextStock}); err != nil {
				return nil, fmt.Errorf("deduct stock for product %d: %w", product.ID, err)
			}

			note := "Sale " + sale.ReceiptNumber
			movement := models.StockMovement{
				ProductID:      product.ID,
				UserID:         &cashierID,
				SaleID:         &sale.ID,
				Kind:           models.StockMovementSale,
				QuantityChange: -qty,
				StockAfter:     nextStock,
				Note:           &note,
			}
			if err := model.Create(ctx, &movement); err != nil {
				return nil, fmt.Errorf("create sale stock movement: %w", err)
			}
		}

		if err := model.CreateMany(ctx, items); err != nil {
			return nil, fmt.Errorf("create sale items: %w", err)
		}

		if input.CustomerID != nil {
			customer, err := model.Query[models.Customer]().
				WhereEq("id", *input.CustomerID).
				LockForUpdate().
				First(ctx)
			if err != nil {
				return nil, fmt.Errorf("lock customer %d: %w", *input.CustomerID, err)
			}

			earnedPoints := max(int(total.Float64()), 0)
			newSpent := customer.TotalSpent.Add(total).Round(2)
			if err := model.Update(ctx, &customer, db.Values{
				"loyalty_points": customer.LoyaltyPoints + earnedPoints,
				"total_spent":    newSpent,
			}); err != nil {
				return nil, fmt.Errorf("update customer loyalty: %w", err)
			}
		}

		return &sale, nil
	})
	if err != nil {
		return nil, err
	}

	if err := model.Load(ctx, sale, "items", "user", "customer"); err != nil {
		return nil, fmt.Errorf("load created sale relations: %w", err)
	}

	return sale, nil
}

func VoidSale(ctx context.Context, saleID int64, actorID int64, reason string) (*models.Sale, error) {
	return db.TransactionValue(ctx, func(ctx context.Context) (*models.Sale, error) {
		sale, err := model.Query[models.Sale]().
			WhereEq("id", saleID).
			LockForUpdate().
			First(ctx)
		if err != nil {
			return nil, fmt.Errorf("lock sale %d: %w", saleID, err)
		}
		if sale.Status == models.SaleVoided {
			return nil, ErrAlreadyVoided
		}

		items, err := model.Related[models.SaleItem](&sale, "items").Get(ctx)
		if err != nil {
			return nil, fmt.Errorf("load sale items for void: %w", err)
		}

		slices.SortFunc(items, func(a, b models.SaleItem) int {
			var aid, bid int64
			if a.ProductID != nil {
				aid = *a.ProductID
			}
			if b.ProductID != nil {
				bid = *b.ProductID
			}
			return cmp.Compare(aid, bid)
		})

		for _, item := range items {
			if item.ProductID == nil {
				continue
			}

			product, err := model.Query[models.Product]().
				WhereEq("id", *item.ProductID).
				LockForUpdate().
				First(ctx)
			if db.IsNotFound(err) {
				continue
			}
			if err != nil {
				return nil, fmt.Errorf("lock product %d for void: %w", *item.ProductID, err)
			}

			nextStock := product.Stock + item.Quantity
			if err := model.Update(ctx, &product, db.Values{"stock": nextStock}); err != nil {
				return nil, fmt.Errorf("restore stock for product %d: %w", product.ID, err)
			}

			note := "Voided " + sale.ReceiptNumber + ": " + reason
			movement := models.StockMovement{
				ProductID:      product.ID,
				UserID:         &actorID,
				SaleID:         &sale.ID,
				Kind:           models.StockMovementVoid,
				QuantityChange: item.Quantity,
				StockAfter:     nextStock,
				Note:           &note,
			}
			if err := model.Create(ctx, &movement); err != nil {
				return nil, fmt.Errorf("record void stock movement: %w", err)
			}
		}

		if sale.CustomerID != nil {
			customer, err := model.Query[models.Customer]().
				WhereEq("id", *sale.CustomerID).
				LockForUpdate().
				First(ctx)
			if err != nil && !db.IsNotFound(err) {
				return nil, fmt.Errorf("lock customer for void: %w", err)
			}
			if err == nil {
				pointsToDeduct := max(int(sale.Total.Float64()), 0)
				nextPoints := max(customer.LoyaltyPoints-pointsToDeduct, 0)
				nextSpent := customer.TotalSpent.Sub(sale.Total).Round(2)
				if nextSpent.Sign() < 0 {
					nextSpent = numeric.FromInt(0).Round(2)
				}
				if err := model.Update(ctx, &customer, db.Values{
					"loyalty_points": nextPoints,
					"total_spent":    nextSpent,
				}); err != nil {
					return nil, fmt.Errorf("revert customer spend on void: %w", err)
				}
			}
		}

		now := date.Now(ctx)
		if err := model.Update(ctx, &sale, db.Values{
			"status":       models.SaleVoided,
			"voided_at":    now,
			"voided_by_id": actorID,
			"void_reason":  reason,
		}); err != nil {
			return nil, fmt.Errorf("mark sale voided: %w", err)
		}

		return &sale, nil
	})
}

func randomCode(length int) string {
	text := strings.ToUpper(rand.Text())
	if len(text) >= length {
		return text[:length]
	}

	return text
}
