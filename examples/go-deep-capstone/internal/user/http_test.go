package user

import (
	"context"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"
)

func newTestHandler() http.Handler {
	return Handler(NewService(NewMemoryStore()))
}

func TestCreateThenGet(t *testing.T) {
	handler := newTestHandler()
	create := httptest.NewRequest(http.MethodPost, "/users", strings.NewReader(`{"name":"ada"}`))
	createRecorder := httptest.NewRecorder()
	handler.ServeHTTP(createRecorder, create)
	if createRecorder.Code != http.StatusCreated {
		t.Fatalf("create status = %d, want 201: %s", createRecorder.Code, createRecorder.Body.String())
	}
	var created User
	if err := json.Unmarshal(createRecorder.Body.Bytes(), &created); err != nil {
		t.Fatalf("decode created user: %v", err)
	}
	if created.ID != 1 || created.Name != "ada" {
		t.Fatalf("created = %+v, want {1 ada}", created)
	}

	get := httptest.NewRequest(http.MethodGet, "/users/1", nil)
	getRecorder := httptest.NewRecorder()
	handler.ServeHTTP(getRecorder, get)
	if getRecorder.Code != http.StatusOK {
		t.Fatalf("get status = %d, want 200", getRecorder.Code)
	}
	var fetched User
	if err := json.Unmarshal(getRecorder.Body.Bytes(), &fetched); err != nil {
		t.Fatalf("decode fetched user: %v", err)
	}
	if fetched != created {
		t.Fatalf("fetched = %+v, want %+v", fetched, created)
	}
}

func TestGetMissingIs404(t *testing.T) {
	recorder := httptest.NewRecorder()
	request := httptest.NewRequest(http.MethodGet, "/users/99", nil)
	newTestHandler().ServeHTTP(recorder, request)
	if recorder.Code != http.StatusNotFound {
		t.Fatalf("status = %d, want 404", recorder.Code)
	}
}

func TestCreateRejectsBlankAndInvalidJSON(t *testing.T) {
	cases := []struct {
		name string
		body string
	}{
		{name: "blank", body: `{"name":"   "}`},
		{name: "invalid json", body: `{"name":`},
	}
	for _, testCase := range cases {
		t.Run(testCase.name, func(t *testing.T) {
			recorder := httptest.NewRecorder()
			request := httptest.NewRequest(http.MethodPost, "/users", strings.NewReader(testCase.body))
			newTestHandler().ServeHTTP(recorder, request)
			if recorder.Code != http.StatusBadRequest {
				t.Fatalf("status = %d, want 400", recorder.Code)
			}
		})
	}
}

func TestCreateRejectsOversizedBodyWith413(t *testing.T) {
	body := `{"name":"` + strings.Repeat("a", 1<<20) + `"}`
	recorder := httptest.NewRecorder()
	request := httptest.NewRequest(http.MethodPost, "/users", strings.NewReader(body))
	newTestHandler().ServeHTTP(recorder, request)
	if recorder.Code != http.StatusRequestEntityTooLarge {
		t.Fatalf("status = %d, want 413", recorder.Code)
	}
}

func TestListIsOrdered(t *testing.T) {
	store := NewMemoryStore()
	service := NewService(store)
	for _, name := range []string{"ada", "grace", "linus"} {
		if _, err := service.Create(context.Background(), name); err != nil {
			t.Fatal(err)
		}
	}
	recorder := httptest.NewRecorder()
	request := httptest.NewRequest(http.MethodGet, "/users", nil)
	Handler(service).ServeHTTP(recorder, request)
	if recorder.Code != http.StatusOK {
		t.Fatalf("status = %d, want 200", recorder.Code)
	}
	var users []User
	if err := json.Unmarshal(recorder.Body.Bytes(), &users); err != nil {
		t.Fatal(err)
	}
	if len(users) != 3 || users[0].Name != "ada" || users[2].Name != "linus" {
		t.Fatalf("users = %+v, want id order", users)
	}
}
