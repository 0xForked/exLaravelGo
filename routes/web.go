package routes

import (
	"net/http"

	"go.laravel.com/auth"
	"go.laravel.com/config"
	"go.laravel.com/routing"
	"go.laravel.com/web"

	"app/handlers/categories"
	"app/handlers/customers"
	"app/handlers/dashboard"
	"app/handlers/products"
	"app/handlers/sales"
	"app/handlers/salevoids"
	"app/handlers/sessions"
	"app/handlers/stockadjustments"
	"app/handlers/users"
)

func Web(route *routing.Router, cfg *config.Config) {
	route.Middleware(auth.RedirectIfAuthenticated{}).Group(func(route *routing.Router) {
		route.Get("/login", sessions.Create).Name("login")
		route.Post("/login", sessions.Store).Name("login.store")
	})

	route.Middleware(auth.Authenticate{}).Group(func(route *routing.Router) {
		route.Redirect("/", "/dashboard")
		route.Post("/logout", sessions.Destroy).Name("logout")

		route.Get("/dashboard", dashboard.Show).Name("dashboard")

		// Point of Sale register & checkout
		route.Get("/pos", sales.Create).Name("pos")
		route.Post("/sales", sales.Store).Name("sales.store")

		// Transactions & receipts
		route.Get("/transactions", sales.Index).Name("transactions.index")
		route.Get("/transactions/{sale}", sales.Show).Where("sale", routing.Number).Name("transactions.show")
		route.Post("/transactions/{sale}/void", salevoids.Store).Where("sale", routing.Number).Name("transactions.void")

		// Products, categories & inventory
		route.Get("/products", products.Index).Name("products.index")
		route.Post("/products", products.Store).Name("products.store")
		route.Patch("/products/{product}", products.Update).Where("product", routing.Number).Name("products.update")
		route.Delete("/products/{product}", products.Destroy).Where("product", routing.Number).Name("products.destroy")
		route.Post("/products/{product}/stock", stockadjustments.Store).Where("product", routing.Number).Name("products.stock")

		route.Post("/categories", categories.Store).Name("categories.store")
		route.Patch("/categories/{category}", categories.Update).Where("category", routing.Number).Name("categories.update")
		route.Delete("/categories/{category}", categories.Destroy).Where("category", routing.Number).Name("categories.destroy")

		// Customers & loyalty
		route.Get("/customers", customers.Index).Name("customers.index")
		route.Post("/customers", customers.Store).Name("customers.store")
		route.Patch("/customers/{customer}", customers.Update).Where("customer", routing.Number).Name("customers.update")
		route.Delete("/customers/{customer}", customers.Destroy).Where("customer", routing.Number).Name("customers.destroy")

		// Staff & users (admin policy enforced in handlers)
		route.Get("/users", users.Index).Name("users.index")
		route.Post("/users", users.Store).Name("users.store")
		route.Patch("/users/{user}", users.Update).Where("user", routing.Number).Name("users.update")
		route.Delete("/users/{user}", users.Destroy).Where("user", routing.Number).Name("users.destroy")
	})

	route.Fallback(func(*web.Request) *web.Response {
		return web.Abort(http.StatusNotFound)
	})
}
