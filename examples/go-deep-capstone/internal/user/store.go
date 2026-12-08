package user

import (
	"context"
	"sort"
	"sync"
)

// Store is the smallest storage seam the service needs. A SQL implementation
// can satisfy it without leaking database/sql into the service or handler.
type Store interface {
	Get(context.Context, int) (User, error)
	Create(context.Context, string) (User, error)
	List(context.Context) ([]User, error)
}

// MemoryStore is a concurrency-safe store for tests and local demos.
type MemoryStore struct {
	mu    sync.RWMutex
	users map[int]User
	next  int
}

// NewMemoryStore returns an empty store with IDs starting at 1.
func NewMemoryStore() *MemoryStore {
	return &MemoryStore{users: make(map[int]User), next: 1}
}

// Get returns one user or ErrNotFound.
func (m *MemoryStore) Get(ctx context.Context, id int) (User, error) {
	if err := ctx.Err(); err != nil {
		return User{}, err
	}
	m.mu.RLock()
	defer m.mu.RUnlock()
	value, ok := m.users[id]
	if !ok {
		return User{}, ErrNotFound
	}
	return value, nil
}

// Create assigns the next ID and stores the user.
func (m *MemoryStore) Create(ctx context.Context, name string) (User, error) {
	if err := ctx.Err(); err != nil {
		return User{}, err
	}
	m.mu.Lock()
	defer m.mu.Unlock()
	value := User{ID: m.next, Name: name}
	m.users[value.ID] = value
	m.next++
	return value, nil
}

// List returns users ordered by ID so callers get deterministic output.
func (m *MemoryStore) List(ctx context.Context) ([]User, error) {
	if err := ctx.Err(); err != nil {
		return nil, err
	}
	m.mu.RLock()
	defer m.mu.RUnlock()
	values := make([]User, 0, len(m.users))
	for _, value := range m.users {
		values = append(values, value)
	}
	sort.Slice(values, func(i, j int) bool { return values[i].ID < values[j].ID })
	return values, nil
}
