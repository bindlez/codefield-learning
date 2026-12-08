package user

import (
	"context"
	"strings"
)

// Service owns policy. It validates input and translates storage outcomes into
// domain errors; it never knows about HTTP status codes.
type Service struct {
	store Store
}

// NewService requires a store. Returning an error would be appropriate if the
// store were optional; here a nil store is a programming mistake.
func NewService(store Store) Service {
	return Service{store: store}
}

// Create validates a name and stores the new user.
func (s Service) Create(ctx context.Context, name string) (User, error) {
	name = strings.TrimSpace(name)
	if name == "" {
		return User{}, ErrInvalid
	}
	if len([]rune(name)) > 80 {
		return User{}, ErrInvalid
	}
	return s.store.Create(ctx, name)
}

// Get validates the ID before asking the store.
func (s Service) Get(ctx context.Context, id int) (User, error) {
	if id <= 0 {
		return User{}, ErrInvalid
	}
	return s.store.Get(ctx, id)
}

// List returns every user in deterministic order.
func (s Service) List(ctx context.Context) ([]User, error) {
	return s.store.List(ctx)
}
