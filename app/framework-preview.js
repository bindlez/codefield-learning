// Framework preview: a learning-sized Sinatra/Rails runtime in the browser.
//
// Sinatra apps are executed by the Ruby WASM runner. The small shim below
// supplies the route DSL, params, status/headers, redirects, layouts, and ERB
// that the course teaches. Rails apps use the same ERB/Ruby execution with a
// Rails-shaped route/controller/view admission layer.
//
// This is intentionally a learning runtime, not a production web server. It
// has no sockets, database, sessions, or arbitrary gem loading.

const encoder = new TextEncoder();

export function toHex(value = '') {
  return [...encoder.encode(String(value))]
    .map(byte => byte.toString(16).padStart(2, '0'))
    .join('');
}

export function stripSinatraRequires(source = '') {
  return String(source)
    .split('\n')
    .filter(line => !/^\s*require\s+['"]sinatra(?:\/[^'"]*)?['"]\s*$/.test(line))
    .join('\n');
}

export function matchPath(pattern, path) {
  const names = [];
  const source = String(pattern).split('/').map(part => {
    if (part.startsWith(':')) {
      names.push(part.slice(1));
      return '([^/]+)';
    }
    return part.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }).join('/');
  const match = new RegExp(`^${source}$`).exec(String(path));
  if (!match) return null;
  return Object.fromEntries(names.map((name, index) => [name, decodeURIComponent(match[index + 1] || '')]));
}

export function parseSinatraRoutes(source = '') {
  const routes = [];
  const pattern = /^[ \t]*(get|post|put|patch|delete)\s+['"]([^'"]+)['"]\s+do\b/gm;
  let match;
  while ((match = pattern.exec(String(source)))) {
    routes.push({ method: match[1].toUpperCase(), path: match[2] });
  }
  return routes;
}

export function parseRailsRoutes(source = '') {
  const routes = new Map();
  const add = route => routes.set(`${route.method} ${route.path}`, route);
  const controllerAction = value => {
    const [controller, action] = String(value || '').split('#');
    return controller && action ? { controller, action } : null;
  };
  const text = String(source || '')
    .replace(/^\s*#.*$/gm, '');

  const root = /\broot\s+['"]([^'"]+)['"]/.exec(text);
  if (root?.[1]) {
    const target = controllerAction(root[1]);
    if (target) add({ method: 'GET', path: '/', ...target });
  }

  const resources = /\bresources\s+:([a-z_][a-z0-9_]*)([^\n]*)/g;
  let resource;
  while ((resource = resources.exec(text))) {
    const name = resource[1];
    const base = `/${name}`;
    const options = resource[2] || '';
    const actionList = value => (value.match(/[a-z_]+/g) || []).filter(action => [
      'index', 'new', 'create', 'show', 'edit', 'update', 'destroy'
    ].includes(action));
    const only = /\bonly:\s*(?:\[([^\]]*)\]|%i\[([^\]]*)\]|:([a-z_]+))/.exec(options);
    const except = /\bexcept:\s*(?:\[([^\]]*)\]|%i\[([^\]]*)\]|:([a-z_]+))/.exec(options);
    const allowed = only
      ? new Set(actionList(only[1] || only[2] || only[3]))
      : except
        ? new Set(['index', 'new', 'create', 'show', 'edit', 'update', 'destroy'].filter(action => !actionList(except[1] || except[2] || except[3]).includes(action)))
        : null;
    const route = (method, path, action) => {
      if (!allowed || allowed.has(action)) add({method, path, controller: name, action});
    };
    route('GET', base, 'index');
    route('GET', base + '/new', 'new');
    route('POST', base, 'create');
    route('GET', base + '/:id', 'show');
    route('GET', base + '/:id/edit', 'edit');
    route('PATCH', base + '/:id', 'update');
    route('PUT', base + '/:id', 'update');
    route('DELETE', base + '/:id', 'destroy');
  }

  const explicit = /^[ \t]*(get|post|put|patch|delete)\s+['"]([^'"]+)['"](?:\s*=>\s*|\s*,\s*to:\s*)['"]([^'"]+)['"]/gm;
  let route;
  while ((route = explicit.exec(text))) {
    const target = controllerAction(route[3]);
    if (target) add({ method: route[1].toUpperCase(), path: route[2], ...target });
  }
  return [...routes.values()];
}

export function matchRailsRoute(routes, method, path) {
  const wanted = String(method || 'GET').toUpperCase();
  const ordered = routes
    .filter(route => route.method === wanted || (wanted === 'HEAD' && route.method === 'GET'))
    .sort((left, right) => Number(left.path.includes(':')) - Number(right.path.includes(':')));
  for (const route of ordered) {
    const params = matchPath(route.path, path);
    if (params) return { route, params };
  }
  return null;
}

export function extractRubyMethods(source = '') {
  const lines = String(source).replace(/\r\n?/g, '\n').split('\n');
  const methods = {};
  for (let index = 0; index < lines.length; index += 1) {
    const start = /^([ \t]*)def\s+([a-zA-Z_]\w*[!?=]?)/.exec(lines[index]);
    if (!start) continue;
    const indent = start[1].length;
    const name = start[2];
    const body = [lines[index]];
    let cursor = index + 1;
    for (; cursor < lines.length; cursor += 1) {
      body.push(lines[cursor]);
      if (/^([ \t]*)end\s*(?:#.*)?$/.test(lines[cursor]) && lines[cursor].match(/^([ \t]*)/)[1].length === indent) break;
    }
    methods[name] = body.join('\n');
    index = Math.max(index, cursor);
  }
  return methods;
}

// Ruby WASM ships without the base64 standard library, so payloads travel as
// hex and are packed back into UTF-8 inside the VM.
function rubySource(value) {
  return `[${JSON.stringify(toHex(value))}].pack('H*').force_encoding('UTF-8')`;
}

function rubyJson(value) {
  return `JSON.parse([${JSON.stringify(toHex(JSON.stringify(value)))}].pack('H*').force_encoding('UTF-8'))`;
}

/**
 * Build the Ruby program that executes one Sinatra request.
 * The return value is a JSON string printed to stdout.
 */
export function buildSinatraHarness({ files = {}, request = {} } = {}) {
  const entry = files['app.rb'] ?? files['app.rb.txt'] ?? '';
  const source = stripSinatraRequires(entry);
  const templates = Object.fromEntries(Object.entries(files).filter(([name]) => /\.(erb|html?)$/i.test(name)));
  const payload = { app: source, files: templates };
  return String.raw`require 'json'
require 'stringio'
require 'erb'
require 'cgi'

$cf_app = __APP__
$cf_files = __FILES__
$cf_request = __REQUEST__
$cf_routes = []
$cf_before = []
$cf_params = {}
$cf_status = 200
$cf_headers = { 'Content-Type' => 'text/html; charset=utf-8' }
$cf_layout = nil
$cf_binding = TOPLEVEL_BINDING

def get(path, &block); $cf_routes << ['GET', path, block]; end
def post(path, &block); $cf_routes << ['POST', path, block]; end
def put(path, &block); $cf_routes << ['PUT', path, block]; end
def patch(path, &block); $cf_routes << ['PATCH', path, block]; end
def delete(path, &block); $cf_routes << ['DELETE', path, block]; end
def before(&block); $cf_before << block; end

def __cf_indifferent(hash)
  (hash || {}).each_with_object({}) do |(key, value), result|
    value = __cf_indifferent(value) if value.is_a?(Hash)
    result[key] = value
    result[key.to_sym] = value if key.is_a?(String)
    result[key.to_s] = value if key.is_a?(Symbol)
  end
end

def params
  __cf_indifferent($cf_params)
end

def status(value = nil)
  $cf_status = value unless value.nil?
  $cf_status
end

def headers(hash = nil)
  $cf_headers.merge!(hash) if hash
  $cf_headers
end

def content_type(value)
  $cf_headers['Content-Type'] = value
end

def layout(name)
  $cf_layout = name
end

def h(value)
  ERB::Util.html_escape(value.to_s)
end

def erb(name, options = {})
  path = "views/#{name}.erb"
  source = $cf_files[path] || $cf_files[name.to_s] || raise("Missing template #{path}")
  body = ERB.new(source).result($cf_binding)
  layout_name = options[:layout] || $cf_layout
  if layout_name
    layout_path = "views/#{layout_name}.erb"
    layout_source = $cf_files[layout_path] || $cf_files[layout_name.to_s] || raise("Missing layout #{layout_path}")
    layout_source = layout_source.gsub(/<%=\s*yield\s*%>/) { body }
    body = ERB.new(layout_source).result($cf_binding)
  end
  body
end

def redirect(path, code = 302)
  $cf_status = code
  $cf_headers['Location'] = path
  throw :__cf_halt, ''
end

def halt(body = '', code = nil)
  $cf_status = code if code
  throw :__cf_halt, body.to_s
end

def __cf_match(pattern, path)
  names = []
  source = pattern.split('/', -1).map do |part|
    if part.start_with?(':')
      names << part[1..]
      '([^/]+)'
    else
      Regexp.escape(part)
    end
  end.join('/')
  match = Regexp.new("^#{source}$").match(path)
  return nil unless match
  names.each_with_index.to_h { |name, index| [name, CGI.unescape(match[index + 1])] }
end

def __cf_dispatch
  request = $cf_request
  path = request['path'].to_s
  $cf_params = {}
  (request['query'] || {}).each { |key, value| $cf_params[key] = value }
  (request['body'] || {}).each { |key, value| $cf_params[key] = value }
  matched = nil
  $cf_routes.each do |method, pattern, block|
    next unless method == request['method'].to_s.upcase
    captures = __cf_match(pattern, path)
    next unless captures
    captures.each { |key, value| $cf_params[key] = value }
    matched = [method, pattern, block]
    break
  end
  body = catch(:__cf_halt) do
    $cf_before.each(&:call)
    if matched
      result = matched[2].call
      result.nil? ? '' : result.to_s
    else
      $cf_status = 404
      '<h1>404</h1><p>No route matched the request.</p>'
    end
  end
  {
    status: $cf_status,
    headers: $cf_headers,
    body: body.to_s,
    route: matched ? "#{matched[0]} #{matched[1]}" : nil
  }
end

previous_stdout = $stdout
previous_stderr = $stderr
$stdout = StringIO.new
$stderr = StringIO.new
begin
  eval($cf_app, $cf_binding, '(app.rb)')
  response = __cf_dispatch
rescue Exception => error
  response = {
    status: 500,
    headers: { 'Content-Type' => 'text/html; charset=utf-8' },
    body: "<h1>Application error</h1><pre>#{ERB::Util.html_escape("#{error.class}: #{error.message}")}</pre>",
    error: "#{error.class}: #{error.message}",
    route: nil
  }
ensure
  $stdout = previous_stdout
  $stderr = previous_stderr
end
print JSON.generate(response)`
    .replace('__APP__', rubySource(source))
    .replace('__FILES__', rubyJson(templates))
    .replace('__REQUEST__', rubyJson({
      method: String(request.method || 'GET').toUpperCase(),
      path: String(request.path || '/'),
      query: request.query || {},
      body: request.body || {}
    }));
}

function railsSeedBooks(files) {
  const seeds = files['db/seeds.rb'] || '';
  const books = [];
  const pattern = /Book\.create!?\(([\s\S]*?)\)/g;
  let match;
  while ((match = pattern.exec(seeds))) {
    const attrs = match[1];
    const title = /title:\s*['"]([^'"]+)['"]/.exec(attrs)?.[1];
    const pages = Number(/pages:\s*(\d+)/.exec(attrs)?.[1] || 0);
    if (title) books.push({ title, pages });
  }
  // An intentionally empty seeds file should produce an empty reading list,
  // not silently resurrect the demo rows.
  return books;
}

function railsTemplate(files, controller, action) {
  const candidates = [
    `app/views/${controller}/${action}.html.erb`,
    `app/views/${controller}/${action}.erb`,
    `app/views/${controller}/${action}.html`
  ];
  return candidates.find(name => files[name]) || '';
}

function railsLayout(files) {
  return files['app/views/layouts/application.html.erb']
    || files['app/views/layouts/application.erb']
    || '';
}

/**
 * Build the Ruby program that executes one Rails-shaped request.
 * Routes and controller methods are admitted by the JS adapter; the action
 * body, views, and ERB run in Ruby WASM.
 */
export function buildRailsHarness({ files = {}, request = {}, books = null } = {}) {
  const routes = parseRailsRoutes(files['config/routes.rb'] || '');
  const pathMatch = matchRailsRoute(routes, request.method || 'GET', request.path || '/');
  // Keep an explicit empty array: deleting the last book must not reload the
  // seed data. Only a missing/null book state falls back to seeds.
  const state = Array.isArray(books) ? books : railsSeedBooks(files);
  const savedBooks = state.map((book, index) => ({...book, id: book.id || index + 1}));

  // A missing route must not quietly fall through to the index action. That
  // makes a typo in routes.rb look like a working page.
  if (!pathMatch) {
    return String.raw`require 'json'
response = {
  status: 404,
  headers: { 'Content-Type' => 'text/html; charset=utf-8' },
  body: '<h1>404</h1><p>No route matched the request.</p>',
  route: nil,
  books: __BOOKS__
}
print JSON.generate(response)`
      .replace('__BOOKS__', rubyJson(savedBooks));
  }

  const controller = pathMatch.route.controller || 'books';
  const action = pathMatch.route.action || 'index';
  const controllerSource = files[`app/controllers/${controller}_controller.rb`] || '';
  const methods = extractRubyMethods(controllerSource);
  const fallbackActions = {
    edit: `def edit\n  @book = Book.find(params[:id])\n  render :edit\nend`,
    update: `def update\n  @book = Book.find(params[:id])\n  if @book.update(book_params)\n    redirect_to "/books/#{@book.id}"\n  else\n    render :edit, status: :unprocessable_entity\n  end\nend`,
    destroy: `def destroy\n  @book = Book.find(params[:id])\n  @book.destroy\n  redirect_to "/books"\nend`
  };
  const actionMethod = methods[action] || fallbackActions[action] || `def ${action}\n  render :${action}\nend`;
  const helperMethods = Object.entries(methods)
    .filter(([name]) => !['index', 'show', 'new', 'create', 'edit', 'update', 'destroy'].includes(name))
    .map(([, source]) => source)
    .join('\n');
  // A controller can render a different template than its action name, and a
  // failed create/update renders the form. Pass every controller view so the
  // Ruby harness can honor the render call instead of guessing at build time.
  const viewActions = ['index', 'show', 'new', 'create', 'edit', 'update', 'destroy'];
  const views = Object.fromEntries(viewActions.map(name => {
    const template = name === 'create' ? 'new' : name === 'update' ? 'edit' : name;
    const path = railsTemplate(files, controller, template);
    return [name, path ? files[path] : ''];
  }));
  const layout = railsLayout(files);
  const payload = {
    action,
    params: pathMatch.params || {},
    body: request.body || {},
    query: request.query || {},
    views,
    layout,
    actionMethod,
    helperMethods,
    books: savedBooks,
    controller
  };
  return String.raw`require 'json'
require 'stringio'
require 'erb'

$cf_payload = __PAYLOAD__
$cf_books = $cf_payload['books'].map { |book| { id: book['id'], title: book['title'], pages: book['pages'].to_i } }
$cf_books.each_with_index { |book, index| book[:id] ||= index + 1 }

class PreviewParams
  def initialize(hash = {})
    @hash = hash || {}
  end
  def [](key)
    @hash[key.to_s] || @hash[key.to_sym]
  end
  def require(key)
    value = self[key]
    raise "Missing parameter: #{key}" if value.nil?
    PreviewParams.new(value)
  end
  def permit(*keys)
    keys.each_with_object({}) do |key, result|
      value = self[key]
      result[key.to_s] = value unless value.nil?
    end
  end
  def to_h
    @hash
  end
end

class PreviewNotFound < StandardError; end

class Book
  attr_accessor :id, :title, :pages
  def initialize(attrs = {})
    attrs = attrs.to_h if attrs.respond_to?(:to_h)
    @id = attrs['id'] || attrs[:id]
    @title = attrs['title'] || attrs[:title]
    @pages = (attrs['pages'] || attrs[:pages]).to_i
    @errors = []
  end
  def save
    @errors = []
    @errors << "Title can't be blank" if @title.to_s.strip.empty?
    @errors << "Pages must be greater than 0" if @pages <= 0
    return false unless @errors.empty?
    if @id.nil?
      @id = ($cf_books.map { |book| book[:id] }.compact.max || 0) + 1
      $cf_books << { id: @id, title: @title, pages: @pages }
    else
      row = $cf_books.find { |book| book[:id].to_s == @id.to_s }
      row[:title] = @title if row
      row[:pages] = @pages if row
    end
    true
  end
  def errors
    @errors
  end
  def update(attrs)
    attrs = attrs.to_h if attrs.respond_to?(:to_h)
    @title = attrs['title'] || attrs[:title]
    @pages = (attrs['pages'] || attrs[:pages]).to_i
    save
  end
  def destroy
    $cf_books.reject! { |book| book[:id].to_s == @id.to_s }
    true
  end
  def self.all
    $cf_books.map { |book| new(book) }
  end
  def self.find(id)
    row = $cf_books.find { |book| book[:id].to_s == id.to_s }
    raise PreviewNotFound, "Book #{id} was not found" unless row
    new(row)
  end
  def self.order(*)
    all.sort_by(&:title)
  end
end

class PreviewController
  def initialize(params)
    @params = PreviewParams.new(params)
  end
  def params
    @params
  end
  def render(name, **options)
    @render = name
    @status = options[:status] || 200
    ''
  end
  def redirect_to(path, **options)
    @redirect = path
    @status = options[:status] || 302
    ''
  end
  def book_path(book)
    "/books/#{book.id}"
  end
  def books_path
    '/books'
  end
  def h(value)
    ERB::Util.html_escape(value.to_s)
  end
  __ACTION__
  __HELPERS__
end

def __cf_status_code(value)
  return 422 if value == :unprocessable_entity
  return 404 if value == :not_found
  return 201 if value == :created
  return 204 if value == :no_content
  value.to_i
end

params = PreviewParams.new($cf_payload['params'].merge($cf_payload['query']).merge($cf_payload['body']))
controller = PreviewController.new(params)
previous_stdout = $stdout
previous_stderr = $stderr
$stdout = StringIO.new
$stderr = StringIO.new
begin
  controller.send($cf_payload['action'])
  template = (controller.instance_variable_get(:@render) || $cf_payload['action']).to_s
  status = __cf_status_code(controller.instance_variable_get(:@status) || 200)
  redirect = controller.instance_variable_get(:@redirect)
  body = ''
  unless redirect
    view = ($cf_payload['views'] || {})[template].to_s
    if view.empty?
      status = 500
      body = "<h1>Missing template</h1><p>No view exists for <code>#{ERB::Util.html_escape(template)}</code>.</p>"
    else
      body = controller.instance_eval { ERB.new(view).result(binding) }
      layout = $cf_payload['layout']
      if layout && !layout.empty?
        layout = layout.gsub(/<%=\s*yield\s*%>/) { body }
        body = controller.instance_eval { ERB.new(layout).result(binding) }
      end
    end
  end
  response = {
    status: status,
    headers: { 'Content-Type' => 'text/html; charset=utf-8' },
    body: body,
    redirect: redirect,
    route: "#{$cf_payload['action']}",
    books: $cf_books
  }
rescue PreviewNotFound => error
  response = {
    status: 404,
    headers: { 'Content-Type' => 'text/html; charset=utf-8' },
    body: "<h1>Not found</h1><p>#{ERB::Util.html_escape(error.message)}</p>",
    error: "#{error.class}: #{error.message}",
    route: $cf_payload['action'],
    books: $cf_books
  }
rescue Exception => error
  response = {
    status: 500,
    headers: { 'Content-Type' => 'text/html; charset=utf-8' },
    body: "<h1>Rails preview error</h1><pre>#{ERB::Util.html_escape("#{error.class}: #{error.message}")}</pre>",
    error: "#{error.class}: #{error.message}",
    route: $cf_payload['action'],
    books: $cf_books
  }
ensure
  $stdout = previous_stdout
  $stderr = previous_stderr
end
print JSON.generate(response)`
    .replace('__PAYLOAD__', rubyJson(payload))
    .replace('__ACTION__', actionMethod)
    .replace('__HELPERS__', helperMethods);
}

function layoutTemplate(title, body) {
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <title>${title}</title>
  <style>
    :root { color-scheme: light; font-family: system-ui, sans-serif; }
    body { margin: 0; padding: 28px; background: #f4f1e8; color: #1d2925; }
    main { max-width: 720px; margin: 0 auto; background: #fffdf7; border: 1px solid #d8d0bd; border-radius: 16px; padding: 26px; box-shadow: 0 18px 45px #2d2a2014; }
    h1 { margin-top: 0; letter-spacing: -.04em; }
    a { color: #166b54; }
    input, button { font: inherit; }
    input { width: 100%; box-sizing: border-box; padding: 9px 11px; margin: 4px 0 12px; border: 1px solid #b9b09d; border-radius: 8px; background: #fff; }
    button { padding: 9px 14px; border: 0; border-radius: 8px; background: #166b54; color: #fff; font-weight: 700; cursor: pointer; }
    .muted { color: #6b6559; }
    .nav { display: flex; gap: 14px; margin-bottom: 20px; }
    .pill { display: inline-block; padding: 5px 9px; border-radius: 999px; background: #dff3ea; color: #165b47; font-size: 12px; font-weight: 700; }
    .error { color: #8d2f2f; }
  </style>
</head>
<body><main>${body}</main></body>
</html>`;
}

export const SINATRA_PROJECT = {
  framework: 'sinatra',
  title: 'Palindrome Lab',
  description: 'A complete Sinatra route, a form post, params, and an ERB layout.',
  entry: 'app.rb',
  files: {
    'app.rb': String.raw`get "/" do
  @title = "Palindrome Detector"
  @phrase = "A man, a plan, a canal, panama"
  @result = nil
  erb :index, layout: :layout
end

post "/check" do
  @title = "Palindrome Detector"
  @phrase = params[:phrase].to_s
  normalized = @phrase.downcase.gsub(/[^a-z0-9]/, "")
  @result = normalized == normalized.reverse
  erb :index, layout: :layout
end

get "/about" do
  @title = "About this lab"
  erb :about, layout: :layout
end`,
    'views/layout.erb': String.raw`<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <title><%= h @title %></title>
  <style>
    :root { color-scheme: light; font-family: system-ui, sans-serif; }
    body { margin: 0; padding: 28px; background: #f4f1e8; color: #1d2925; }
    main { max-width: 640px; margin: 0 auto; background: #fffdf7; border: 1px solid #d8d0bd; border-radius: 16px; padding: 26px; box-shadow: 0 18px 45px #2d2a2014; }
    h1 { margin: 0 0 8px; font-size: 2rem; letter-spacing: -.05em; }
    p { line-height: 1.55; }
    a { color: #166b54; }
    form { display: grid; gap: 8px; margin: 20px 0; }
    input { width: 100%; box-sizing: border-box; padding: 10px 12px; border: 1px solid #b9b09d; border-radius: 8px; font: inherit; background: #fff; }
    button { padding: 10px 14px; border: 0; border-radius: 8px; background: #166b54; color: #fff; font-weight: 700; cursor: pointer; }
    .yes { color: #166b54; font-weight: 800; }
    .no { color: #9a3f2f; font-weight: 800; }
    .muted { color: #6b6559; font-size: 13px; }
    nav { display: flex; gap: 14px; margin-bottom: 20px; }
  </style>
</head>
<body>
  <main>
    <nav><a href="/">Detector</a><a href="/about">About</a></nav>
    <%= yield %>
  </main>
</body>
</html>`,
    'views/index.erb': String.raw`<h1><%= h @title %></h1>
<p class="muted">A palindrome reads the same forwards and backwards once punctuation and spaces are ignored.</p>

<form method="post" action="/check">
  <label for="phrase">Your phrase</label>
  <input id="phrase" name="phrase" value="<%= h @phrase %>" autocomplete="off">
  <button type="submit">Check the phrase</button>
</form>

<% if @result == true %>
  <p class="yes">Yes — that phrase is a palindrome.</p>
<% elsif @result == false %>
  <p class="no">Not quite — that phrase is not a palindrome.</p>
<% end %>`,
    'views/about.erb': String.raw`<h1><%= h @title %></h1>
<p>This app is running entirely in your browser. The Ruby route block executed in a WebAssembly VM, then ERB turned the instance variables into HTML.</p>
<p class="muted">Try changing the route, the view, or the CSS and press Preview again.</p>
<p><a href="/">Back to the detector</a></p>`
  }
};

export const RAILS_PROJECT = {
  framework: 'rails',
  title: 'Reading List',
  description: 'Routes, a controller, ERB views, a form, and a tiny in-memory Book model.',
  entry: 'config/routes.rb',
  files: {
    'config/routes.rb': String.raw`Rails.application.routes.draw do
  root "books#index"
  resources :books
end`,
    'app/controllers/books_controller.rb': String.raw`class BooksController < ApplicationController
  def index
    @books = Book.order(:title)
    render :index
  end

  def show
    @book = Book.find(params[:id])
    render :show
  end

  def new
    @book = Book.new
    render :new
  end

  def create
    @book = Book.new(book_params)
    if @book.save
      redirect_to "/books/#{@book.id}"
    else
      render :new, status: :unprocessable_entity
    end
  end

  def edit
    @book = Book.find(params[:id])
    render :edit
  end

  def update
    @book = Book.find(params[:id])
    if @book.update(book_params)
      redirect_to "/books/#{@book.id}"
    else
      render :edit, status: :unprocessable_entity
    end
  end

  def destroy
    @book = Book.find(params[:id])
    @book.destroy
    redirect_to "/books"
  end

  private

  def book_params
    params.require(:book).permit(:title, :pages)
  end
end`,
    'app/views/layouts/application.html.erb': String.raw`<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <title>Reading List</title>
  <style>
    :root { color-scheme: light; font-family: system-ui, sans-serif; }
    body { margin: 0; padding: 28px; background: #eef4f1; color: #172923; }
    main { max-width: 680px; margin: 0 auto; background: #fff; border: 1px solid #c9d9d1; border-radius: 16px; padding: 26px; box-shadow: 0 18px 45px #18392d16; }
    h1 { margin-top: 0; letter-spacing: -.04em; }
    a { color: #126a50; }
    ul { padding-left: 20px; line-height: 1.8; }
    li { margin: 8px 0; }
    form { display: grid; gap: 8px; max-width: 420px; }
    input { padding: 10px 12px; border: 1px solid #a9beb4; border-radius: 8px; font: inherit; }
    button { width: fit-content; padding: 10px 14px; border: 0; border-radius: 8px; background: #126a50; color: #fff; font-weight: 700; cursor: pointer; }
    .muted { color: #60746b; }
    nav { display: flex; gap: 14px; margin-bottom: 20px; }
  </style>
</head>
<body><main><nav><a href="/books">Books</a><a href="/books/new">Add a book</a></nav><%= yield %></main></body>
</html>`,
    'app/views/books/index.html.erb': String.raw`<h1>Reading list</h1>
<p class="muted"><%= @books.length %> books, sorted by title.</p>
<ul>
  <% @books.each do |book| %>
    <li><a href="/books/<%= book.id %>"><%= h book.title %></a> <span class="muted">— <%= book.pages %> pages</span></li>
  <% end %>
</ul>
<p><a href="/books/new">Add another book →</a></p>`,
    'app/views/books/show.html.erb': String.raw`<h1><%= h @book.title %></h1>
<p class="muted"><%= @book.pages %> pages</p>
<p><a href="/books/<%= @book.id %>/edit">Edit this book</a> · <a href="/books">← Back to the list</a></p>`,
    'app/views/books/edit.html.erb': String.raw`<h1>Edit <%= h @book.title %></h1>
<% if @book && @book.errors && !@book.errors.empty? %>
  <p class="error"><%= h @book.errors.join(", ") %></p>
<% end %>
<form method="post" action="/books/<%= @book.id %>">
  <input type="hidden" name="_method" value="patch">
  <label for="title">Title</label>
  <input id="title" name="book[title]" value="<%= h @book.title %>">
  <label for="pages">Pages</label>
  <input id="pages" name="book[pages]" value="<%= h @book.pages %>">
  <button type="submit">Save changes</button>
</form>
<form method="post" action="/books/<%= @book.id %>">
  <input type="hidden" name="_method" value="delete">
  <button type="submit" style="background:#8d3b35">Delete book</button>
</form>
<p><a href="/books/<%= @book.id %>">Cancel</a></p>`,
    'app/views/books/new.html.erb': String.raw`<h1>Add a book</h1>
<% if @book && @book.errors && !@book.errors.empty? %>
  <p class="error"><%= h @book.errors.join(", ") %></p>
<% end %>
<form method="post" action="/books">
  <label for="title">Title</label>
  <input id="title" name="book[title]" value="<%= h(@book&.title) %>">
  <label for="pages">Pages</label>
  <input id="pages" name="book[pages]" value="<%= h(@book&.pages) %>">
  <button type="submit">Create book</button>
</form>
<p><a href="/books">Cancel</a></p>`,
    'db/seeds.rb': String.raw`Book.create!(title: "The Pragmatic Programmer", pages: 352)
Book.create!(title: "Ruby Under a Microscope", pages: 320)
Book.create!(title: "Practical Object-Oriented Design", pages: 304)`
  }
};

export function projectFor(framework = 'sinatra') {
  return String(framework).toLowerCase() === 'rails' ? RAILS_PROJECT : SINATRA_PROJECT;
}

export function defaultFiles(framework = 'sinatra') {
  const project = projectFor(framework);
  return Object.fromEntries(Object.entries(project.files).map(([name, content]) => [name, content]));
}

export function routeSummary(framework, files) {
  if (framework === 'rails') {
    return parseRailsRoutes(files['config/routes.rb'] || '').map(route => `${route.method} ${route.path} → ${route.controller}#${route.action}`);
  }
  return parseSinatraRoutes(files['app.rb'] || '').map(route => `${route.method} ${route.path}`);
}

export function frameDocument(body, path = '/') {
  const source = String(body || '');
  const html = /<html[\s>]/i.test(source)
    ? source
    : layoutTemplate('Preview', source);
  const bridge = `<script>
(() => {
  const currentPath = ${JSON.stringify(String(path || '/'))};
  document.addEventListener('click', event => {
    const link = event.target.closest('a[href]');
    if (!link || link.target || link.hasAttribute('download')) return;
    const href = link.getAttribute('href');
    if (!href || href.startsWith('#') || /^[a-z]+:/i.test(href)) return;
    event.preventDefault();
    parent.postMessage({ type: 'codefield:web-navigate', path: href }, '*');
  });
  document.addEventListener('submit', event => {
    if (event.defaultPrevented) return;
    const form = event.target;
    event.preventDefault();
    const data = [...new FormData(form).entries()];
    const override = data.find(([key]) => key === '_method')?.[1];
    const fields = data.filter(([key]) => key !== '_method');
    let method = (form.getAttribute('method') || 'GET').toUpperCase();
    if (method === 'POST' && override) method = String(override).toUpperCase();
    parent.postMessage({
      type: 'codefield:web-submit',
      method,
      path: form.getAttribute('action') || currentPath,
      data: fields
    }, '*');
  });
})();
</script>`;
  if (/<\/body>/i.test(html)) return html.replace(/<\/body>/i, `${bridge}</body>`);
  return `${html}${bridge}`;
}
