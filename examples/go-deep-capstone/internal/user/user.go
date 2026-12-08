// Package user owns the user domain: types, errors, policy, and storage seams.
package user

import "errors"

// ErrNotFound means the requested user does not exist.
var ErrNotFound = errors.New("user not found")

// ErrInvalid means the request failed domain validation.
var ErrInvalid = errors.New("invalid user")

// User is the domain value. JSON tags belong to the transport DTO when the
// domain and wire shapes diverge; this small service keeps them together.
type User struct {
	ID   int    `json:"id"`
	Name string `json:"name"`
}
