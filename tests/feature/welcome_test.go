package feature_test

import (
	"testing"

	"app/database/factories"
	"app/tests"
)

func TestRootRedirectsGuestsToLoginAndStaffToDashboard(t *testing.T) {
	client := tests.New(t)

	client.Get("/").AssertRedirect("/login")
	client.Get("/login").AssertOK().AssertInertia("Auth/Login")

	staff := client.Create(factories.User)
	client.ActingAs(&staff).Get("/").AssertRedirect("/dashboard")
	client.ActingAs(&staff).Get("/dashboard").AssertOK().AssertInertia("Dashboard/Show")
}
