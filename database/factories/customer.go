package factories

import (
	"go.laravel.com/factory"

	"app/models"
)

var Customer = factory.New(func(fake *factory.Faker) models.Customer {
	email := fake.Unique().Email()
	phone := fake.PhoneNumber()

	return models.Customer{
		Name:  fake.Name(),
		Email: &email,
		Phone: &phone,
	}
})
