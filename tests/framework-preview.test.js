import assert from 'node:assert/strict';
import test from 'node:test';
import {readFile} from 'node:fs/promises';
import {createRequire} from 'node:module';
import {
  buildRailsHarness,
  buildSinatraHarness,
  defaultFiles,
  parseRailsRoutes,
  parseSinatraRoutes,
  routeSummary,
  SINATRA_PROJECT,
  RAILS_PROJECT
} from '../app/framework-preview.js';

const require = createRequire(new URL('../leetcode-extension/package.json', import.meta.url));
const {DefaultRubyVM} = require('@ruby/wasm-wasi/dist/browser');
const bytes = await readFile(new URL('../leetcode-extension/node_modules/@ruby/4.0-wasm-wasi/dist/ruby+stdlib.wasm', import.meta.url));
const {vm} = await DefaultRubyVM(await WebAssembly.compile(bytes));

function runRuby(code) {
  return vm.eval(`require 'stringio'
out = StringIO.new
$stdout = out
begin
${code}
ensure
$stdout = STDOUT
end
out.string`);
}

function runSinatra(files, request) {
  return JSON.parse(runRuby(buildSinatraHarness({files, request})));
}

function runRails(files, request, books) {
  return JSON.parse(runRuby(buildRailsHarness({files, request, books})));
}

function sinatraFiles(overrides = {}) {
  return {...defaultFiles('sinatra'), ...overrides};
}

function railsFiles(overrides = {}) {
  return {...defaultFiles('rails'), ...overrides};
}

test('Sinatra route summaries and route parsing', () => {
  assert.deepEqual(parseSinatraRoutes(SINATRA_PROJECT.files['app.rb']), [
    {method: 'GET', path: '/'},
    {method: 'POST', path: '/check'},
    {method: 'GET', path: '/about'}
  ]);
  assert.deepEqual(routeSummary('sinatra', sinatraFiles()), [
    'GET /',
    'POST /check',
    'GET /about'
  ]);
});

test('Sinatra harness renders ERB through a layout and route params', () => {
  const response = runSinatra(sinatraFiles(), {method: 'GET', path: '/'});
  assert.equal(response.status, 200);
  assert.match(response.body, /Palindrome Detector/);
  assert.match(response.body, /name="phrase"/);
  assert.match(response.body, /A man, a plan/);
  assert.equal(response.route, 'GET /');
});

test('Sinatra harness executes POST params and instance variables', () => {
  const response = runSinatra(sinatraFiles(), {
    method: 'POST',
    path: '/check',
    body: {phrase: 'Never odd or even'}
  });
  assert.equal(response.status, 200);
  assert.match(response.body, /Yes — that phrase is a palindrome/);
  assert.match(response.body, /value="Never odd or even"/);
});

test('Sinatra harness handles named route params, status, redirects, and 404s', () => {
  const files = sinatraFiles({
    'app.rb': `get "/hello/:name" do
  @title = "Hello"
  @name = params[:name]
  status 201
  erb :hello, layout: :layout
end

get "/go" do
  redirect "/hello/there"
end`,
    'views/hello.erb': '<h1><%= h @title %></h1><p><%= h @name %></p>'
  });
  const hello = runSinatra(files, {method: 'GET', path: '/hello/Ada'});
  assert.equal(hello.status, 201);
  assert.match(hello.body, /Ada/);

  const redirect = runSinatra(files, {method: 'GET', path: '/go'});
  assert.equal(redirect.status, 302);
  assert.equal(redirect.headers.Location, '/hello/there');

  const missing = runSinatra(files, {method: 'GET', path: '/nope'});
  assert.equal(missing.status, 404);
  assert.match(missing.body, /No route matched/);
});

test('Sinatra harness keeps query and nested form params out of the route path', () => {
  const files = sinatraFiles({
    'app.rb': `get "/query" do
  @title = "Query"
  @q = params[:q]
  erb :query, layout: :layout
end

post "/nested" do
  @title = "Nested"
  @book = params[:book][:title]
  erb :nested, layout: :layout
end`,
    'views/query.erb': '<p id="q"><%= h @q %></p>',
    'views/nested.erb': '<p id="book"><%= h @book %></p>'
  });
  const query = runSinatra(files, {method: 'GET', path: '/query', query: {q: 'ruby'}});
  assert.equal(query.status, 200);
  assert.match(query.body, /ruby/);

  const nested = runSinatra(files, {
    method: 'POST',
    path: '/nested',
    query: {from: 'form'},
    body: {book: {title: 'Dune'}}
  });
  assert.equal(nested.status, 200);
  assert.match(nested.body, /Dune/);
});

test('Sinatra layout insertion preserves backslashes and capture-looking text', () => {
  const files = sinatraFiles({
    'app.rb': 'get "/" do\n  erb :index, layout: :layout\nend',
    'views/index.erb': '<p>literal \\1 and $1</p>'
  });
  const response = runSinatra(files, {method: 'GET', path: '/'});
  assert.equal(response.status, 200);
  assert.match(response.body, /literal \\1 and \$1/);
});

test('Sinatra harness reports application errors as a previewable error page', () => {
  const files = sinatraFiles({'app.rb': 'get "/" do\n  raise "boom"\nend'});
  const response = runSinatra(files, {method: 'GET', path: '/'});
  assert.equal(response.status, 500);
  assert.match(response.body, /RuntimeError: boom/);
  assert.match(response.error, /RuntimeError: boom/);
});

test('Rails route parser expands resources and explicit routes', () => {
  const routes = parseRailsRoutes(RAILS_PROJECT.files['config/routes.rb']);
  assert.ok(routes.some(route => route.method === 'GET' && route.path === '/'));
  assert.ok(routes.some(route => route.method === 'GET' && route.path === '/books'));
  assert.ok(routes.some(route => route.method === 'GET' && route.path === '/books/new'));
  assert.ok(routes.some(route => route.method === 'POST' && route.path === '/books'));
  assert.ok(routes.some(route => route.method === 'GET' && route.path === '/books/:id'));
  assert.ok(routes.some(route => route.method === 'PATCH' && route.path === '/books/:id'));
});

test('Rails route parser respects resources only and except', () => {
  const only = parseRailsRoutes(`resources :books, only: [:index, :show]`);
  assert.deepEqual(only.map(route => `${route.method} ${route.path}`), [
    'GET /books',
    'GET /books/:id'
  ]);

  const except = parseRailsRoutes(`resources :books, except: [:destroy]`);
  assert.ok(!except.some(route => route.action === 'destroy'));
  assert.ok(except.some(route => route.action === 'update'));
});

test('Rails harness renders index, show, and create through controller actions', () => {
  const files = railsFiles();
  const index = runRails(files, {method: 'GET', path: '/'});
  assert.equal(index.status, 200);
  assert.match(index.body, /Reading list/);
  assert.match(index.body, /The Pragmatic Programmer/);
  assert.equal(index.books.length, 3);

  const show = runRails(files, {method: 'GET', path: '/books/2'}, index.books);
  assert.equal(show.status, 200);
  assert.match(show.body, /Ruby Under a Microscope/);

  const created = runRails(files, {
    method: 'POST',
    path: '/books',
    body: {book: {title: 'The Little Schemer', pages: '216'}}
  }, index.books);
  assert.equal(created.status, 302);
  assert.equal(created.redirect, '/books/4');
  assert.equal(created.books.length, 4);
  assert.equal(created.books[3].title, 'The Little Schemer');

  const shown = runRails(files, {method: 'GET', path: '/books/4'}, created.books);
  assert.equal(shown.status, 200);
  assert.match(shown.body, /The Little Schemer/);
});

test('Rails harness shows validation errors in the form', () => {
  const files = railsFiles();
  const response = runRails(files, {
    method: 'POST',
    path: '/books',
    body: {book: {title: '', pages: '0'}}
  }, [{id: 1, title: 'A Book', pages: 100}]);
  assert.equal(response.status, 422);
  assert.match(response.body, /Title can&#39;t be blank/);
  assert.match(response.body, /Pages must be greater than 0/);
});

test('Rails harness returns a real 404 for an unknown route', () => {
  const response = runRails(railsFiles(), {method: 'GET', path: '/no-such-page'});
  assert.equal(response.status, 404);
  assert.match(response.body, /No route matched/);
  assert.doesNotMatch(response.body, /Reading list/);
  assert.equal(response.route, null);
});

test('Rails harness returns 404 and keeps the list for a missing record', () => {
  const response = runRails(railsFiles(), {method: 'GET', path: '/books/999'});
  assert.equal(response.status, 404);
  assert.match(response.body, /Book 999 was not found/);
  assert.equal(response.books.length, 3);
});

test('Rails harness can edit and update a book through its resource routes', () => {
  const files = railsFiles();
  const edit = runRails(files, {method: 'GET', path: '/books/1/edit'});
  assert.equal(edit.status, 200);
  assert.match(edit.body, /Edit The Pragmatic Programmer/);
  assert.match(edit.body, /name="_method" value="patch"/);

  const updated = runRails(files, {
    method: 'PATCH',
    path: '/books/1',
    body: {book: {title: 'The Pragmatic Programmer, 2nd ed.', pages: '400'}}
  }, edit.books);
  assert.equal(updated.status, 302);
  assert.equal(updated.redirect, '/books/1');
  assert.equal(updated.books[0].title, 'The Pragmatic Programmer, 2nd ed.');
  assert.equal(updated.books[0].pages, 400);

  const removed = runRails(files, {method: 'DELETE', path: '/books/1'}, updated.books);
  assert.equal(removed.status, 302);
  assert.equal(removed.redirect, '/books');
  assert.equal(removed.books.length, 2);
});

test('Rails harness honors an explicit render target', () => {
  const files = railsFiles({
    'app/controllers/books_controller.rb': `class BooksController < ApplicationController
  def index
    @book = Book.find(1)
    render :show
  end
end`
  });
  const response = runRails(files, {method: 'GET', path: '/'});
  assert.equal(response.status, 200);
  assert.match(response.body, /The Pragmatic Programmer/);
  assert.match(response.body, /352 pages/);
});

test('Rails harness keeps an empty list after deleting the last book', () => {
  const files = railsFiles();
  const deleted = runRails(files, {method: 'DELETE', path: '/books/1'}, [
    {id: 1, title: 'Only Book', pages: 12}
  ]);
  assert.equal(deleted.status, 302);
  assert.deepEqual(deleted.books, []);

  const index = runRails(files, {method: 'GET', path: '/'}, deleted.books);
  assert.equal(index.status, 200);
  assert.match(index.body, /0 books/);
  assert.doesNotMatch(index.body, /The Pragmatic Programmer/);
});

test('Rails harness treats empty seeds as an empty list, not demo data', () => {
  const files = railsFiles({'db/seeds.rb': ''});
  const index = runRails(files, {method: 'GET', path: '/'});
  assert.equal(index.status, 200);
  assert.deepEqual(index.books, []);
  assert.match(index.body, /0 books/);
});
