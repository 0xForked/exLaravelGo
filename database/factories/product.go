package factories

import (
	"strings"

	"go.laravel.com/factory"

	"app/models"
)

var Product = factory.New(func(fake *factory.Faker) models.Product {
	return models.Product{
		Name:              fake.Words(2),
		SKU:               "SKU-" + strings.ToUpper(fake.Alphanumeric(6)),
		Price:             fake.Decimal(200, 5000, 2),
		Cost:              fake.Decimal(100, 190, 2),
		Stock:             fake.Number(15, 100),
		LowStockThreshold: 5,
		Unit:              "pcs",
		Active:            true,
	}
})
