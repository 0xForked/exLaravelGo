package seeders

import (
	"context"

	laravel "go.laravel.com"
	"go.laravel.com/date"
	"go.laravel.com/db"
	"go.laravel.com/hash"
	"go.laravel.com/model"
	"go.laravel.com/numeric"

	"app/actions"
	"app/models"
)

var All = []laravel.Seeder{
	{Name: "database", Run: database},
}

func database(ctx context.Context) error {
	hashedPassword, err := hash.Make(ctx, "password123")
	if err != nil {
		return err
	}

	now := date.Now(ctx)

	staffSeeds := []struct {
		Name  string
		Email string
		Role  models.UserRole
	}{
		{Name: "Alex Rivera", Email: "admin@exla.pos", Role: models.RoleAdmin},
		{Name: "Maya Lin", Email: "manager@exla.pos", Role: models.RoleManager},
		{Name: "Jordan Patel", Email: "cashier@exla.pos", Role: models.RoleCashier},
	}

	var cashierUser models.User
	for _, s := range staffSeeds {
		u, _, err := model.UpdateOrCreate[models.User](
			ctx,
			db.Values{"email": s.Email},
			db.Values{
				"name":              s.Name,
				"password":          hashedPassword,
				"role":              s.Role,
				"active":            true,
				"email_verified_at": now,
			},
		)
		if err != nil {
			return err
		}
		if s.Role == models.RoleCashier {
			cashierUser = u
		}
	}

	catSeeds := []struct {
		Name  string
		Color string
	}{
		{Name: "Specialty Coffee", Color: "#0f172a"},
		{Name: "Cold Beverages", Color: "#0284c7"},
		{Name: "Artisan Bakery", Color: "#d97706"},
		{Name: "Kitchen & Plates", Color: "#059669"},
		{Name: "Retail & Beans", Color: "#7c3aed"},
	}

	catIDs := make(map[string]int64, len(catSeeds))
	for _, c := range catSeeds {
		cat, _, err := model.UpdateOrCreate[models.Category](
			ctx,
			db.Values{"name": c.Name},
			db.Values{"color": c.Color},
		)
		if err != nil {
			return err
		}
		catIDs[c.Name] = cat.ID
	}

	productSeeds := []struct {
		Category string
		SKU      string
		Barcode  string
		Name     string
		Price    string
		Cost     string
		Stock    int
		Low      int
		Unit     string
	}{
		{"Specialty Coffee", "COF-ESP", "899001001001", "Double Espresso", "3.50", "0.95", 120, 15, "cup"},
		{"Specialty Coffee", "COF-LAT", "899001001002", "Oat Milk Flat White", "5.25", "1.45", 85, 15, "cup"},
		{"Specialty Coffee", "COF-CAP", "899001001003", "Classic Cappuccino", "4.75", "1.20", 90, 15, "cup"},
		{"Specialty Coffee", "COF-V60", "899001001004", "Pour-Over Ethiopia Single Origin", "6.50", "2.10", 40, 10, "cup"},
		{"Cold Beverages", "CLD-MAT", "899001002001", "Iced Ceremonial Matcha Latte", "6.00", "1.90", 60, 12, "cup"},
		{"Cold Beverages", "CLD-BRW", "899001002002", "Nitro Cold Brew", "5.50", "1.50", 4, 8, "cup"},
		{"Cold Beverages", "CLD-YUZ", "899001002003", "Sparkling Yuzu Espresso Tonic", "5.75", "1.65", 45, 10, "cup"},
		{"Artisan Bakery", "BAK-CRO", "899001003001", "French Butter Croissant", "4.25", "1.30", 32, 8, "pcs"},
		{"Artisan Bakery", "BAK-ALM", "899001003002", "Twice-Baked Almond Croissant", "5.25", "1.75", 3, 6, "pcs"},
		{"Artisan Bakery", "BAK-CIN", "899001003003", "Cardamom Cinnamon Bun", "4.75", "1.40", 28, 6, "pcs"},
		{"Kitchen & Plates", "KIT-AVO", "899001004001", "Sourdough Avocado & Poached Egg", "12.50", "4.20", 25, 5, "plate"},
		{"Kitchen & Plates", "KIT-PAS", "899001004002", "Smoked Pastrami Melt Panini", "13.75", "4.80", 22, 5, "plate"},
		{"Retail & Beans", "RET-ETH", "899001005001", "Ethiopia Yirgacheffe Beans (250g)", "18.00", "8.50", 18, 5, "bag"},
		{"Retail & Beans", "RET-TUM", "899001005002", "Insulated Ceramic Travel Tumbler", "26.00", "11.00", 14, 4, "pcs"},
	}

	productsBySKU := make(map[string]models.Product, len(productSeeds))
	for _, p := range productSeeds {
		cid := catIDs[p.Category]
		barcode := p.Barcode
		existing, err := model.Query[models.Product]().WhereEq("sku", p.SKU).First(ctx)
		if db.IsNotFound(err) {
			prod := models.Product{
				CategoryID:        &cid,
				SKU:               p.SKU,
				Barcode:           &barcode,
				Name:              p.Name,
				Price:             numeric.MustParse(p.Price),
				Cost:              numeric.MustParse(p.Cost),
				Stock:             p.Stock,
				LowStockThreshold: p.Low,
				Unit:              p.Unit,
				Active:            true,
			}
			if err := model.Create(ctx, &prod); err != nil {
				return err
			}
			productsBySKU[p.SKU] = prod
		} else if err != nil {
			return err
		} else {
			productsBySKU[p.SKU] = existing
		}
	}

	customerSeeds := []struct {
		Name  string
		Email string
		Phone string
	}{
		{Name: "Elena Rostova", Email: "elena@example.com", Phone: "+1-555-0142"},
		{Name: "Marcus Vance", Email: "marcus@example.com", Phone: "+1-555-0198"},
		{Name: "Sora Takahashi", Email: "sora@example.com", Phone: "+1-555-0175"},
	}

	var firstCustomer models.Customer
	for i, c := range customerSeeds {
		email := c.Email
		phone := c.Phone
		cust, _, err := model.UpdateOrCreate[models.Customer](
			ctx,
			db.Values{"email": email},
			db.Values{
				"name":  c.Name,
				"phone": phone,
			},
		)
		if err != nil {
			return err
		}
		if i == 0 {
			firstCustomer = cust
		}
	}

	hasSales, err := model.Query[models.Sale]().Exists(ctx)
	if err != nil {
		return err
	}
	if !hasSales && cashierUser.ID > 0 {
		latte := productsBySKU["COF-LAT"]
		croissant := productsBySKU["BAK-CRO"]
		beans := productsBySKU["RET-ETH"]

		if latte.ID > 0 && croissant.ID > 0 {
			_, err = actions.CheckoutSale(ctx, cashierUser.ID, actions.CheckoutInput{
				CustomerID: &firstCustomer.ID,
				Items: []actions.CheckoutItemInput{
					{ProductID: latte.ID, Quantity: 2},
					{ProductID: croissant.ID, Quantity: 2},
				},
				DiscountAmount: numeric.MustParse("0.00"),
				TaxRate:        numeric.MustParse("8.00"),
				PaymentMethod:  models.PaymentCard,
				PaidAmount:     numeric.MustParse("20.52"),
			})
			if err != nil {
				return err
			}
		}

		if beans.ID > 0 {
			_, err = actions.CheckoutSale(ctx, cashierUser.ID, actions.CheckoutInput{
				CustomerID: nil,
				Items: []actions.CheckoutItemInput{
					{ProductID: beans.ID, Quantity: 1},
				},
				DiscountAmount: numeric.MustParse("1.00"),
				TaxRate:        numeric.MustParse("8.00"),
				PaymentMethod:  models.PaymentCash,
				PaidAmount:     numeric.MustParse("20.00"),
			})
			if err != nil {
				return err
			}
		}
	}

	return nil
}
