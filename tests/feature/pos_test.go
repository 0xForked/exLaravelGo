package feature_test

import (
	"fmt"
	"net/url"
	"testing"

	"go.laravel.com/db"
	"go.laravel.com/hash"
	"go.laravel.com/model"
	"go.laravel.com/numeric"

	"app/database/factories"
	"app/models"
	"app/tests"
)

func TestAuthenticationAllowsActiveStaffAndRejectsSuspendedStaff(t *testing.T) {
	client := tests.New(t)

	hashed, err := hash.Make(client.Context(), "secret1234")
	if err != nil {
		t.Fatal(err)
	}

	_ = client.Create(factories.User, func(u *models.User) {
		u.Email = "cashier@pos.test"
		u.Password = hashed
		u.Active = true
	})

	_ = client.Create(factories.User.State(factories.Inactive), func(u *models.User) {
		u.Email = "suspended@pos.test"
		u.Password = hashed
	})

	client.From("/login").Post("/login", url.Values{
		"email":    {"suspended@pos.test"},
		"password": {"secret1234"},
	}).AssertInvalid("email")

	client.From("/login").Post("/login", url.Values{
		"email":    {"cashier@pos.test"},
		"password": {"secret1234"},
	}).AssertRedirect("/dashboard")
}

func TestUserManagementRequiresAdministratorRole(t *testing.T) {
	client := tests.New(t)

	cashier := client.Create(factories.User)
	admin := client.Create(factories.User.State(factories.Admin))

	client.ActingAs(&cashier).Get("/users").AssertForbidden()

	client.ActingAs(&admin).Get("/users").AssertOK().AssertInertia("Users/Index")

	client.ActingAs(&admin).From("/users").Post("/users", url.Values{
		"name":     {"New Store Manager"},
		"email":    {"newmanager@pos.test"},
		"password": {"password123"},
		"role":     {"manager"},
		"active":   {"1"},
	}).AssertRedirectBackWithoutErrors()

	client.AssertDatabaseHas("users", db.Values{
		"email":  "newmanager@pos.test",
		"role":   "manager",
		"active": true,
	})
}

func TestManagersCanCreateProductsAndAdjustStock(t *testing.T) {
	client := tests.New(t)

	cashier := client.Create(factories.User)
	manager := client.Create(factories.User.State(factories.Manager))
	category := client.Create(factories.Category)

	client.ActingAs(&cashier).From("/products").Post("/products", url.Values{
		"name":  {"Unauthorized Item"},
		"sku":   {"UNAUTH-1"},
		"price": {"5.00"},
		"unit":  {"pcs"},
	}).AssertForbidden()

	client.ActingAs(&manager).From("/products").Post("/products", url.Values{
		"category_id":         {fmt.Sprintf("%d", category.ID)},
		"name":                {"Iced Latte"},
		"sku":                 {"bev-latte"},
		"price":               {"5.50"},
		"cost":                {"1.50"},
		"stock":               {"20"},
		"low_stock_threshold": {"5"},
		"unit":                {"cup"},
		"active":              {"1"},
	}).AssertRedirectBackWithoutErrors()

	product, err := model.Query[models.Product]().WhereEq("sku", "BEV-LATTE").First(client.Context())
	if err != nil {
		t.Fatalf("expected created product: %v", err)
	}
	if product.Stock != 20 {
		t.Fatalf("expected initial stock 20, got %d", product.Stock)
	}

	client.ActingAs(&manager).From("/products").Post(fmt.Sprintf("/products/%d/stock", product.ID), url.Values{
		"kind":            {"restock"},
		"quantity_change": {"15"},
		"note":            {"Morning delivery"},
	}).AssertRedirectBackWithoutErrors()

	reloaded, err := model.Find[models.Product](client.Context(), product.ID)
	if err != nil {
		t.Fatal(err)
	}
	if reloaded.Stock != 35 {
		t.Fatalf("expected stock 35 after restock, got %d", reloaded.Stock)
	}
}

func TestPOSCheckoutDeductsStockAwardsPointsAndVoidRestoresThem(t *testing.T) {
	client := tests.New(t)

	cashier := client.Create(factories.User)
	manager := client.Create(factories.User.State(factories.Manager))
	customer := client.Create(factories.Customer)
	product := client.Create(factories.Product, func(p *models.Product) {
		p.Name = "Espresso Beans"
		p.SKU = "BEAN-01"
		p.Price = numeric.MustParse("10.00")
		p.Cost = numeric.MustParse("4.00")
		p.Stock = 10
	})

	client.ActingAs(&cashier).PostJSON("/sales", map[string]any{
		"items": []map[string]any{
			{"product_id": product.ID, "quantity": 25},
		},
		"discount_amount": "0.00",
		"tax_rate":        "10.00",
		"payment_method":  "cash",
		"paid_amount":     "300.00",
	}).AssertUnprocessable().AssertInvalid("items")

	client.ActingAs(&cashier).PostJSON("/sales", map[string]any{
		"customer_id": customer.ID,
		"items": []map[string]any{
			{"product_id": product.ID, "quantity": 2},
		},
		"discount_amount": "2.00",
		"tax_rate":        "10.00",
		"payment_method":  "cash",
		"paid_amount":     "20.00",
		"notes":           "Gift bag",
	}).AssertRedirectContains("/pos?receipt=")

	sale, err := model.Query[models.Sale]().First(client.Context())
	if err != nil {
		t.Fatalf("expected sale record: %v", err)
	}
	if !sale.Total.Equal(numeric.MustParse("19.80")) {
		t.Fatalf("expected total 19.80, got %s", sale.Total)
	}
	if !sale.ChangeAmount.Equal(numeric.MustParse("0.20")) {
		t.Fatalf("expected change 0.20, got %s", sale.ChangeAmount)
	}

	afterSaleProduct, err := model.Find[models.Product](client.Context(), product.ID)
	if err != nil {
		t.Fatal(err)
	}
	if afterSaleProduct.Stock != 8 {
		t.Fatalf("expected stock 8 after sale, got %d", afterSaleProduct.Stock)
	}

	afterSaleCustomer, err := model.Find[models.Customer](client.Context(), customer.ID)
	if err != nil {
		t.Fatal(err)
	}
	if afterSaleCustomer.LoyaltyPoints != 19 {
		t.Fatalf("expected 19 loyalty points, got %d", afterSaleCustomer.LoyaltyPoints)
	}

	client.ActingAs(&cashier).From("/transactions").Post(fmt.Sprintf("/transactions/%d/void", sale.ID), url.Values{
		"reason": {"Attempted by cashier"},
	}).AssertForbidden()

	client.ActingAs(&manager).From("/transactions").Post(fmt.Sprintf("/transactions/%d/void", sale.ID), url.Values{
		"reason": {"Customer changed mind"},
	}).AssertRedirectBackWithoutErrors()

	voidedSale, err := model.Find[models.Sale](client.Context(), sale.ID)
	if err != nil {
		t.Fatal(err)
	}
	if voidedSale.Status != models.SaleVoided {
		t.Fatalf("expected sale status voided, got %s", voidedSale.Status)
	}

	restoredProduct, err := model.Find[models.Product](client.Context(), product.ID)
	if err != nil {
		t.Fatal(err)
	}
	if restoredProduct.Stock != 10 {
		t.Fatalf("expected stock restored to 10 after void, got %d", restoredProduct.Stock)
	}

	revertedCustomer, err := model.Find[models.Customer](client.Context(), customer.ID)
	if err != nil {
		t.Fatal(err)
	}
	if revertedCustomer.LoyaltyPoints != 0 {
		t.Fatalf("expected loyalty points reverted to 0, got %d", revertedCustomer.LoyaltyPoints)
	}
}

func TestSeederAndAllPOSPagesRenderCleanly(t *testing.T) {
	client := tests.New(t)
	client.Seed()

	admin, err := model.Query[models.User]().WhereEq("email", "admin@exla.pos").First(client.Context())
	if err != nil {
		t.Fatalf("expected seeded admin: %v", err)
	}

	client.ActingAs(&admin).Get("/dashboard").AssertOK().AssertInertia("Dashboard/Show")
	client.ActingAs(&admin).Get("/pos").AssertOK().AssertInertia("POS/Terminal")
	client.ActingAs(&admin).Get("/products").AssertOK().AssertInertia("Products/Index")
	client.ActingAs(&admin).Get("/customers").AssertOK().AssertInertia("Customers/Index")
	client.ActingAs(&admin).Get("/transactions").AssertOK().AssertInertia("Transactions/Index")
	client.ActingAs(&admin).Get("/users").AssertOK().AssertInertia("Users/Index")

	firstSale, err := model.Query[models.Sale]().First(client.Context())
	if err != nil {
		t.Fatalf("expected seeded sale: %v", err)
	}
	client.ActingAs(&admin).Get(fmt.Sprintf("/transactions/%d", firstSale.ID)).AssertOK().AssertInertia("Transactions/Show")
}
