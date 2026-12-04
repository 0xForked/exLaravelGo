package factories

import (
	"fmt"

	"go.laravel.com/factory"

	"app/models"
)

var Category = factory.New(func(fake *factory.Faker) models.Category {
	return models.Category{
		Name:  fmt.Sprintf("%s %s", fake.Word(), fake.Alphanumeric(4)),
		Color: fake.Pick("#0f172a", "#0284c7", "#059669", "#d97706", "#dc2626", "#7c3aed"),
	}
})
