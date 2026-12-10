import"./route-chunk-7VZHHAMM.js";import"./route-chunk-AJNTH7MH.js";import{S as X}from"./route-chunk-3JYWAXPO.js";import"./route-chunk-3CMIR2OB.js";import"./route-chunk-NGKSK6OY.js";import"./route-chunk-WQM4PTVM.js";import"./route-chunk-FO3GJPQR.js";import"./route-chunk-RYZ5O2BV.js";import"./route-chunk-AI4LZGDW.js";import"./route-chunk-LDWGC3RR.js";import"./route-chunk-66EW4E5F.js";import{p as Z}from"./route-chunk-YCUNNSNB.js";import"./route-chunk-RLM37Q7M.js";import"./route-chunk-C7LIGPNB.js";import"./route-chunk-2YWVE4MQ.js";import"./route-chunk-7B3XXHO2.js";import"./route-chunk-QTVYYLVT.js";import"./route-chunk-JWTYL473.js";import"./route-chunk-PM3FN3XD.js";import"./route-chunk-22ABRFBK.js";import"./route-chunk-VIAO3ZUI.js";import"./route-chunk-OISSLQ36.js";import"./route-chunk-RXJ4A3MP.js";var he=new TextEncoder;function ee(e=""){return[...he.encode(String(e))].map(t=>t.toString(16).padStart(2,"0")).join("")}function be(e=""){return String(e).split(`
`).filter(t=>!/^\s*require\s+['"]sinatra(?:\/[^'"]*)?['"]\s*$/.test(t)).join(`
`)}function me(e,t){let o=[],a=String(e).split("/").map(s=>s.startsWith(":")?(o.push(s.slice(1)),"([^/]+)"):s.replace(/[.*+?^${}()|[\]\\]/g,"\\$&")).join("/"),n=new RegExp(`^${a}$`).exec(String(t));return n?Object.fromEntries(o.map((s,i)=>[s,decodeURIComponent(n[i+1]||"")])):null}function ge(e=""){let t=[],o=/^[ \t]*(get|post|put|patch|delete)\s+['"]([^'"]+)['"]\s+do\b/gm,a;for(;a=o.exec(String(e));)t.push({method:a[1].toUpperCase(),path:a[2]});return t}function te(e=""){let t=new Map,o=u=>t.set(`${u.method} ${u.path}`,u),a=u=>{let[h,w]=String(u||"").split("#");return h&&w?{controller:h,action:w}:null},n=String(e||"").replace(/^\s*#.*$/gm,""),s=/\broot\s+['"]([^'"]+)['"]/.exec(n);if(s?.[1]){let u=a(s[1]);u&&o({method:"GET",path:"/",...u})}let i=/\bresources\s+:([a-z_][a-z0-9_]*)([^\n]*)/g,l;for(;l=i.exec(n);){let u=l[1],h=`/${u}`,w=l[2]||"",R=f=>(f.match(/[a-z_]+/g)||[]).filter(E=>["index","new","create","show","edit","update","destroy"].includes(E)),P=/\bonly:\s*(?:\[([^\]]*)\]|%i\[([^\]]*)\]|:([a-z_]+))/.exec(w),$=/\bexcept:\s*(?:\[([^\]]*)\]|%i\[([^\]]*)\]|:([a-z_]+))/.exec(w),B=P?new Set(R(P[1]||P[2]||P[3])):$?new Set(["index","new","create","show","edit","update","destroy"].filter(f=>!R($[1]||$[2]||$[3]).includes(f))):null,y=(f,E,A)=>{(!B||B.has(A))&&o({method:f,path:E,controller:u,action:A})};y("GET",h,"index"),y("GET",h+"/new","new"),y("POST",h,"create"),y("GET",h+"/:id","show"),y("GET",h+"/:id/edit","edit"),y("PATCH",h+"/:id","update"),y("PUT",h+"/:id","update"),y("DELETE",h+"/:id","destroy")}let d=/^[ \t]*(get|post|put|patch|delete)\s+['"]([^'"]+)['"](?:\s*=>\s*|\s*,\s*to:\s*)['"]([^'"]+)['"]/gm,p;for(;p=d.exec(n);){let u=a(p[3]);u&&o({method:p[1].toUpperCase(),path:p[2],...u})}return[...t.values()]}function ye(e,t,o){let a=String(t||"GET").toUpperCase(),n=e.filter(s=>s.method===a||a==="HEAD"&&s.method==="GET").sort((s,i)=>Number(s.path.includes(":"))-Number(i.path.includes(":")));for(let s of n){let i=me(s.path,o);if(i)return{route:s,params:i}}return null}function ke(e=""){let t=String(e).replace(/\r\n?/g,`
`).split(`
`),o={};for(let a=0;a<t.length;a+=1){let n=/^([ \t]*)def\s+([a-zA-Z_]\w*[!?=]?)/.exec(t[a]);if(!n)continue;let s=n[1].length,i=n[2],l=[t[a]],d=a+1;for(;d<t.length&&(l.push(t[d]),!(/^([ \t]*)end\s*(?:#.*)?$/.test(t[d])&&t[d].match(/^([ \t]*)/)[1].length===s));d+=1);o[i]=l.join(`
`),a=Math.max(a,d)}return o}function _e(e){return`[${JSON.stringify(ee(e))}].pack('H*').force_encoding('UTF-8')`}function L(e){return`JSON.parse([${JSON.stringify(ee(JSON.stringify(e)))}].pack('H*').force_encoding('UTF-8'))`}function re({files:e={},request:t={}}={}){let o=e["app.rb"]??e["app.rb.txt"]??"",a=be(o),n=Object.fromEntries(Object.entries(e).filter(([i])=>/\.(erb|html?)$/i.test(i))),s={app:a,files:n};return String.raw`require 'json'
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
print JSON.generate(response)`.replace("__APP__",_e(a)).replace("__FILES__",L(n)).replace("__REQUEST__",L({method:String(t.method||"GET").toUpperCase(),path:String(t.path||"/"),query:t.query||{},body:t.body||{}}))}function we(e){let t=e["db/seeds.rb"]||"",o=[],a=/Book\.create!?\(([\s\S]*?)\)/g,n;for(;n=a.exec(t);){let s=n[1],i=/title:\s*['"]([^'"]+)['"]/.exec(s)?.[1],l=Number(/pages:\s*(\d+)/.exec(s)?.[1]||0);i&&o.push({title:i,pages:l})}return o}function ve(e,t,o){return[`app/views/${t}/${o}.html.erb`,`app/views/${t}/${o}.erb`,`app/views/${t}/${o}.html`].find(n=>e[n])||""}function xe(e){return e["app/views/layouts/application.html.erb"]||e["app/views/layouts/application.erb"]||""}function oe({files:e={},request:t={},books:o=null}={}){let a=te(e["config/routes.rb"]||""),n=ye(a,t.method||"GET",t.path||"/"),i=(Array.isArray(o)?o:we(e)).map((f,E)=>({...f,id:f.id||E+1}));if(!n)return String.raw`require 'json'
response = {
  status: 404,
  headers: { 'Content-Type' => 'text/html; charset=utf-8' },
  body: '<h1>404</h1><p>No route matched the request.</p>',
  route: nil,
  books: __BOOKS__
}
print JSON.generate(response)`.replace("__BOOKS__",L(i));let l=n.route.controller||"books",d=n.route.action||"index",p=e[`app/controllers/${l}_controller.rb`]||"",u=ke(p),h={edit:`def edit
  @book = Book.find(params[:id])
  render :edit
end`,update:`def update
  @book = Book.find(params[:id])
  if @book.update(book_params)
    redirect_to "/books/#{@book.id}"
  else
    render :edit, status: :unprocessable_entity
  end
end`,destroy:`def destroy
  @book = Book.find(params[:id])
  @book.destroy
  redirect_to "/books"
end`},w=u[d]||h[d]||`def ${d}
  render :${d}
end`,R=Object.entries(u).filter(([f])=>!["index","show","new","create","edit","update","destroy"].includes(f)).map(([,f])=>f).join(`
`),$=Object.fromEntries(["index","show","new","create","edit","update","destroy"].map(f=>{let A=ve(e,l,f==="create"?"new":f==="update"?"edit":f);return[f,A?e[A]:""]})),B=xe(e),y={action:d,params:n.params||{},body:t.body||{},query:t.query||{},views:$,layout:B,actionMethod:w,helperMethods:R,books:i,controller:l};return String.raw`require 'json'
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
print JSON.generate(response)`.replace("__PAYLOAD__",L(y)).replace("__ACTION__",w).replace("__HELPERS__",R)}function $e(e,t){return`<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <title>${e}</title>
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
<body><main>${t}</main></body>
</html>`}var Ee={framework:"sinatra",title:"Palindrome Lab",description:"A complete Sinatra route, a form post, params, and an ERB layout.",entry:"app.rb",files:{"app.rb":String.raw`get "/" do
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
end`,"views/layout.erb":String.raw`<!doctype html>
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
</html>`,"views/index.erb":String.raw`<h1><%= h @title %></h1>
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
<% end %>`,"views/about.erb":String.raw`<h1><%= h @title %></h1>
<p>This app is running entirely in your browser. The Ruby route block executed in a WebAssembly VM, then ERB turned the instance variables into HTML.</p>
<p class="muted">Try changing the route, the view, or the CSS and press Preview again.</p>
<p><a href="/">Back to the detector</a></p>`}},Se={framework:"rails",title:"Reading List",description:"Routes, a controller, ERB views, a form, and a tiny in-memory Book model.",entry:"config/routes.rb",files:{"config/routes.rb":String.raw`Rails.application.routes.draw do
  root "books#index"
  resources :books
end`,"app/controllers/books_controller.rb":String.raw`class BooksController < ApplicationController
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
end`,"app/views/layouts/application.html.erb":String.raw`<!doctype html>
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
</html>`,"app/views/books/index.html.erb":String.raw`<h1>Reading list</h1>
<p class="muted"><%= @books.length %> books, sorted by title.</p>
<ul>
  <% @books.each do |book| %>
    <li><a href="/books/<%= book.id %>"><%= h book.title %></a> <span class="muted">— <%= book.pages %> pages</span></li>
  <% end %>
</ul>
<p><a href="/books/new">Add another book →</a></p>`,"app/views/books/show.html.erb":String.raw`<h1><%= h @book.title %></h1>
<p class="muted"><%= @book.pages %> pages</p>
<p><a href="/books/<%= @book.id %>/edit">Edit this book</a> · <a href="/books">← Back to the list</a></p>`,"app/views/books/edit.html.erb":String.raw`<h1>Edit <%= h @book.title %></h1>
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
<p><a href="/books/<%= @book.id %>">Cancel</a></p>`,"app/views/books/new.html.erb":String.raw`<h1>Add a book</h1>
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
<p><a href="/books">Cancel</a></p>`,"db/seeds.rb":String.raw`Book.create!(title: "The Pragmatic Programmer", pages: 352)
Book.create!(title: "Ruby Under a Microscope", pages: 320)
Book.create!(title: "Practical Object-Oriented Design", pages: 304)`}};function b(e="sinatra"){return String(e).toLowerCase()==="rails"?Se:Ee}function j(e="sinatra"){let t=b(e);return Object.fromEntries(Object.entries(t.files).map(([o,a])=>[o,a]))}function ne(e,t){return e==="rails"?te(t["config/routes.rb"]||"").map(o=>`${o.method} ${o.path} \u2192 ${o.controller}#${o.action}`):ge(t["app.rb"]||"").map(o=>`${o.method} ${o.path}`)}function ae(e,t="/"){let o=String(e||""),a=/<html[\s>]/i.test(o)?o:$e("Preview",o),n=`<script>
(() => {
  const currentPath = ${JSON.stringify(String(t||"/"))};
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
<\/script>`;return/<\/body>/i.test(a)?a.replace(/<\/body>/i,`${n}</body>`):`${a}${n}`}var de=new URLSearchParams(location.search),se=de.get("lesson"),Te=de.get("framework"),J=e=>`codefield.weblab.${e}.v1`,M=2,r={framework:Te==="rails"?"rails":"sinatra",files:{},currentFile:"",books:null,deletedFiles:[],editor:null,path:"/",method:"GET",history:[],historyIndex:-1,busy:!1,saveTimers:{}},c=e=>document.querySelector(e),ce=c("#preview-frame"),V=c("#address"),v=c("#request-log"),ie=c("#preview-status"),D=c("#run-preview"),z=c("#app-editor"),N=c("#file-tabs"),T=c("#file-dialog"),Fe=c("#file-dialog-form"),Oe=c("#file-dialog-title"),Ce=c("#file-dialog-copy"),Re=c("#file-dialog-field"),m=c("#file-dialog-input"),Pe=c("#file-dialog-help"),H=c("#file-dialog-error"),U=c("#file-dialog-submit"),S="create";function ue(e,t=""){ie.textContent=e,ie.className="weblab-status"+(t?` is-${t}`:"")}function I(e){document.body.dataset.weblabTab=e;for(let t of document.querySelectorAll("[data-weblab-tab]"))t.setAttribute("aria-selected",String(t.dataset.weblabTab===e))}function G(e){r.busy=e,D.disabled=e,D.textContent=e?"Running\u2026":"\u25B6  Preview";for(let t of document.querySelectorAll("[data-framework], #reset-project"))t.disabled=e}function pe(e){try{let t=JSON.parse(localStorage.getItem(J(e))||"null");if(!t||typeof t!="object"||!t.files||typeof t.files!="object"||!t.files["app.rb"]&&e==="sinatra"||!t.files["config/routes.rb"]&&e==="rails")return null;let o=Array.isArray(t.deletedFiles)?t.deletedFiles.filter(n=>typeof n=="string"):[];t.deletedFiles=o.filter(n=>!Object.hasOwn(t.files,n));for(let[n,s]of Object.entries(j(e)))!Object.hasOwn(t.files,n)&&!t.deletedFiles.includes(n)&&(t.files[n]=s);let a=t.files["app/views/books/edit.html.erb"];return(t.starterVersion||1)<M&&e==="rails"&&a?.includes(`onsubmit="return confirm('Delete this book?')"`)&&(t.files["app/views/books/edit.html.erb"]=a.replace(` onsubmit="return confirm('Delete this book?')"`,"")),t.starterVersion=M,t}catch{return null}}function F(e=r.framework,t=r.files,o=r.books,a=r.deletedFiles){clearTimeout(r.saveTimers[e]),r.saveTimers[e]=setTimeout(()=>{try{localStorage.setItem(J(e),JSON.stringify({files:t,books:o,deletedFiles:a,starterVersion:M}))}catch{}},240)}function Ae(e,t){let o=t==="rails"?["config/routes.rb","app/controllers/books_controller.rb"]:["app.rb"];return Object.keys(e).sort((a,n)=>{let s=o.indexOf(a),i=o.indexOf(n);if(s!==-1||i!==-1)return(s===-1?99:s)-(i===-1?99:i);let l=a.endsWith(".erb"),d=n.endsWith(".erb");return l!==d?l?-1:1:a.localeCompare(n)})}function je(e){return e.endsWith(".erb")?"erb":e.includes("routes")?"routes":"ruby"}function O(){N.replaceChildren();for(let a of Ae(r.files,r.framework)){let n=document.createElement("button");n.type="button",n.className="weblab-tab",n.dataset.file=a,n.dataset.kind=je(a),n.setAttribute("role","tab"),n.setAttribute("aria-selected",String(a===r.currentFile));let s=document.createElement("i");s.className="file-dot",s.setAttribute("aria-hidden","true");let i=document.createElement("span");i.textContent=a.split("/").pop(),i.title=a,n.append(s,i),n.onclick=()=>Y(a),N.append(n)}let e=document.createElement("button");e.type="button",e.className="weblab-tab weblab-tab-add",e.id="new-file",e.title="Add a file",e.setAttribute("aria-label","Add a file"),e.textContent="\uFF0B",e.onclick=Le,N.append(e);let t=document.createElement("button");t.type="button",t.className="weblab-tab weblab-tab-rename",t.title=r.currentFile===b(r.framework).entry?"The entry file cannot be renamed":"Rename the current file",t.setAttribute("aria-label","Rename the current file"),t.textContent="\u270E",t.disabled=r.currentFile===b(r.framework).entry,t.onclick=De,N.append(t);let o=document.createElement("button");o.type="button",o.className="weblab-tab weblab-tab-remove",o.title="Delete the current file",o.setAttribute("aria-label","Delete the current file"),o.textContent="\u2212",o.disabled=r.currentFile===b(r.framework).entry||Object.keys(r.files).length<=1,o.onclick=Ie,N.append(o)}function Ne(e){return String(e||"").trim().replace(/^\.\//,"")}function qe(e){if(!e)return"Enter a project path.";if(e.length>160)return"Keep the project path under 160 characters.";if(e.includes(".."))return"Project paths cannot contain \u201C..\u201D.";if(!/^[a-z0-9][a-z0-9_./-]*\.(?:rb|erb|html)$/i.test(e))return"Use a path ending in .rb, .erb, or .html.";if(r.framework==="sinatra"){if(e!=="app.rb"&&!e.startsWith("views/"))return"Sinatra files live at app.rb or under views/."}else if(!/^(?:app|config|db)\//.test(e))return"Rails files live under app/, config/, or db/.";return""}function Be(e){if(!Object.hasOwn(r.files,e))return e;let t=e.lastIndexOf("."),o=e.slice(0,t),a=e.slice(t);for(let n=2;n<100;n+=1){let s=`${o}-${n}${a}`;if(!Object.hasOwn(r.files,s))return s}return e}function q(e=""){H.textContent=e,H.hidden=!e,m.setAttribute("aria-invalid",String(!!e))}function k(){T.open&&T.close()}function K(e){if(r.busy||!r.currentFile)return;let t=b(r.framework).entry;if(e==="rename"&&r.currentFile===t||e==="delete"&&(r.currentFile===t||Object.keys(r.files).length<=1))return;e==="create"&&r.editor&&(r.files[r.currentFile]=r.editor.getValue()),e==="rename"&&r.editor&&(r.files[r.currentFile]=r.editor.getValue()),S=e,q();let o=e==="delete",a=e==="rename";Re.hidden=o,m.disabled=o,m.required=!o,m.value=o?"":a?r.currentFile:Be(r.framework==="rails"?"app/views/books/hello.html.erb":"views/hello.erb"),Oe.textContent=o?"Delete file":a?"Rename file":"New file",Ce.textContent=o?`Delete ${r.currentFile} from this browser project? This cannot be undone.`:a?"Move this file to a new path. Its contents stay with it; route strings that name the old file are not rewritten.":`Add a file to the ${r.framework==="rails"?"Rails":"Sinatra"} project.`,Pe.textContent=r.framework==="rails"?"Use app/views/\u2026, app/controllers/\u2026, config/, or db/.":"Use app.rb or a path under views/, such as views/hello.erb.",U.textContent=o?"Delete file":a?"Rename file":"Create file",U.classList.toggle("is-danger",o),U.classList.toggle("is-primary",!o),T.showModal(),queueMicrotask(()=>{o?c("#file-dialog-cancel").focus():(m.focus(),m.select())})}function Le(){K("create")}function De(){K("rename")}function Ie(){K("delete")}function Ue(e){r.deletedFiles=r.deletedFiles.filter(t=>t!==e),r.files[e]=e.endsWith(".erb")||e.endsWith(".html")?`<h1>New page</h1>
<p>Edit this view, then preview the route that renders it.</p>`:e.endsWith("routes.rb")?`Rails.application.routes.draw do
  # root "books#index"
end`:`# New Ruby file
`,F(),k(),Y(e)}function Ge(e){let t=r.currentFile;if(!t||!Object.hasOwn(r.files,t)||e===t){k();return}r.files[e]=r.files[t],delete r.files[t],r.deletedFiles=r.deletedFiles.filter(o=>o!==e),r.deletedFiles.includes(t)||r.deletedFiles.push(t),r.currentFile=e,F(),k(),O(),x(),C()}function Me(){let e=r.currentFile,t=b(r.framework).entry;if(!e||e===t||Object.keys(r.files).length<=1){k();return}r.deletedFiles.includes(e)||r.deletedFiles.push(e),delete r.files[e],r.currentFile=r.files[t]?t:Object.keys(r.files)[0],F(),k(),O(),x(),C()}function x(){let e=ne(r.framework,r.files);c("#route-count").textContent=`${e.length} ${e.length===1?"route":"routes"}`;let t=c("#route-list");t.replaceChildren();let o=_(r.path).path,n=e.map(i=>{let[l,d]=i.split(" ");return{route:i,method:l,path:d}}).some(i=>i.method===r.method&&i.path===o),s=(i,l)=>{let d=String(i).split("/"),p=String(l).split("/");return d.length===p.length&&d.every((u,h)=>u.startsWith(":")||u===p[h])};for(let i of e){let l=document.createElement("code");l.className="weblab-route",l.textContent=i;let[d,p]=i.split(" ");d===r.method&&(p===o||!n&&s(p,o))&&l.classList.add("is-match"),t.append(l)}}function C(){r.editor?.destroy(),z.replaceChildren();let e=r.files[r.currentFile]??"";r.editor=X(z,{ctrlEnter:"run",language:"ruby",surface:"popout",value:e,label:`Edit ${r.currentFile}`,autoIndent:!0,formatOnEnter:!0,onChange:t=>{r.files[r.currentFile]=t,F(),(r.currentFile==="app.rb"||r.currentFile==="config/routes.rb")&&x()}}),r.editor.focus?.()}function Y(e){Object.hasOwn(r.files,e)&&(r.editor&&(r.files[r.currentFile]=r.editor.getValue()),r.currentFile=e,O(),C(),x())}function fe(){let e=b(r.framework);c("#project-title").textContent=e.title,c("#weblab-subtitle").textContent=e.description+" Everything executes in this browser.",c("#framework-badge").textContent=r.framework.toUpperCase();for(let o of document.querySelectorAll("[data-framework]"))o.setAttribute("aria-pressed",String(o.dataset.framework===r.framework));let t=r.framework==="sinatra"?"Sinatra routes, params, and ERB execute in Ruby WASM. This is a learning runtime, not a production server.":"A Rails-shaped route, controller, view, and in-memory model. This is a learning runtime, not a production server.";c("#editor-hint").textContent=t+" Press Preview to make a request."}function ze(e){if(e===r.framework||r.busy)return;r.editor&&(r.files[r.currentFile]=r.editor.getValue()),F(r.framework,r.files,r.books,r.deletedFiles),r.framework=e;let t=pe(e);r.files=t?.files||j(e),r.books=t?.books||null,r.deletedFiles=Array.isArray(t?.deletedFiles)?t.deletedFiles:[],r.currentFile=r.files[b(e).entry]?b(e).entry:Object.keys(r.files)[0],r.path="/",r.method="GET",r.history=[],r.historyIndex=-1;try{let o=new URL(location.href);o.searchParams.set("framework",e),history.replaceState(null,"",o)}catch{}fe(),O(),x(),C(),g({path:"/",method:"GET",record:!0})}function _(e,t=r.path){let o=String(e||"").trim()||"/";try{let a=new URL(o,`http://preview.local${t.startsWith("/")?t:"/"+t}`),n={};for(let[s,i]of a.searchParams)n[s]=i;return{path:a.pathname,search:a.search,query:n}}catch{return{path:o.split("?")[0]||"/",search:o.includes("?")?"?"+o.split("?").slice(1).join("?"):"",query:{}}}}function He(e=[]){let t={};for(let[o,a]of e){let n=String(o).replace(/\]/g,"").split("[").filter(Boolean);if(!n.length)continue;let s=t;for(let i=0;i<n.length;i+=1){let l=n[i];i===n.length-1?s[l]=String(a):s=s[l]||={}}}return t}function We(e,t){let o=new URLSearchParams(t||{}).toString();return o?`${e}?${o}`:e}function Je(e,t,o){let a=v.querySelector(".muted");a&&a.remove();let n=document.createElement("div");n.className="log-row"+(o.status>=500?" is-error":"");let s=document.createElement("strong");s.textContent=String(o.status);let i=document.createElement("span");if(i.textContent=`${e} ${t}${o.route?` \xB7 ${o.route}`:""}`,n.append(s,i),v.append(n),o.error){let l=document.createElement("div");l.className="log-detail",l.textContent=o.error,v.append(l)}for(;v.children.length>18;)v.firstElementChild.remove();v.scrollTop=v.scrollHeight}async function Ve(e,t,o={}){let a=_(e),n=r.framework==="sinatra"?re({files:r.files,request:{method:t,path:a.path,query:a.query,body:o}}):oe({files:r.files,request:{method:t,path:a.path,query:a.query,body:o},books:r.books}),s=await Z("ruby",n);if(!s.ok)return{status:0,body:`<h1>Preview did not start</h1><pre>${W(s.error||"Ruby could not run this app.")}</pre>`,error:s.error||"Ruby could not run this app."};let i=String(s.output||"").trim();try{return JSON.parse(i)}catch{return{status:0,body:`<h1>Preview output was not a response</h1><pre>${W(i||s.error||"No output.")}</pre>`,error:i||s.error||"No preview output."}}}function W(e){return String(e).replace(/[&<>"']/g,t=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[t])}function le(e,t,o){let a=performance.now();ce.srcdoc=ae(e.body||"",t),V.value=t,c("#preview-latency").textContent=`${Math.max(1,Math.round(performance.now()-a))}ms`,Je(o,t,e);let n=Number(e.status);ue(n?String(n):"ERROR",n>=500||!n?"error":n>=400?"warning":""),e.books&&(r.books=e.books,F(r.framework,r.files,r.books)),(e.error||e.status>=400)&&I("preview")}async function g({path:e=r.path,method:t="GET",body:o={},record:a=!0,redirects:n=0,reveal:s=!1}={}){if(r.busy)return;let i=_(e),l=i.path+i.search;G(!0),ue("RUNNING","running");try{let d=await Ve(l,t,o);if(le(d,l,t),d.redirect&&n<4){let p=_(d.redirect);G(!1),await g({path:p.path+p.search,method:"GET",record:a,redirects:n+1,reveal:s});return}if(r.path=l,r.method=t,a&&!d.redirect){let p=r.history[r.historyIndex];(!p||p.path!==l||p.method!==t)&&(r.history=r.history.slice(0,r.historyIndex+1),r.history.push({path:l,method:t,body:o}),r.historyIndex=r.history.length-1)}x(),Q(),(d.error||d.status>=400||s)&&I("preview")}catch(d){le({status:0,body:`<h1>Preview error</h1><pre>${W(d?.message||d)}</pre>`,error:String(d?.message||d)},l,t),I("preview")}finally{G(!1)}}function Q(){c("#preview-back").disabled=r.historyIndex<=0}function Ke(){if(r.historyIndex<=0)return;r.historyIndex-=1;let e=r.history[r.historyIndex];g({path:e.path,method:e.method,body:e.body||{},record:!1}),Q()}function Ye(){if(r.busy)return;let e=b(r.framework);r.files=j(r.framework),r.books=null,r.deletedFiles=[],r.currentFile=e.entry,r.path="/",r.method="GET",r.history=[],r.historyIndex=-1,clearTimeout(r.saveTimers[r.framework]);try{localStorage.removeItem(J(r.framework))}catch{}O(),x(),C(),g({path:"/",method:"GET",record:!0})}function Qe(){let e=b(r.framework),t=pe(r.framework);if(r.files=t?.files||j(r.framework),r.books=t?.books||null,r.deletedFiles=Array.isArray(t?.deletedFiles)?t.deletedFiles:[],r.currentFile=r.files[e.entry]?e.entry:Object.keys(r.files)[0],r.path="/",r.method="GET",r.history=[{path:"/",method:"GET",body:{}}],r.historyIndex=0,document.body.dataset.weblabTab="code",se){let o=c("#lesson-return");o.hidden=!1,o.href=`./learn.html?lesson=${encodeURIComponent(se)}`}else c("#lesson-return").hidden=!0;fe(),O(),x(),C(),Q(),g({path:"/",method:"GET",record:!1})}window.addEventListener("message",e=>{if(e.source!==ce.contentWindow)return;let t=e.data||{};if(t.type==="codefield:web-navigate"){let o=_(t.path);g({path:o.path+o.search,method:"GET",record:!0,reveal:!0});return}if(t.type==="codefield:web-submit"){let o=_(t.path),a=String(t.method||"GET").toUpperCase(),n=He(t.data||[]);if(a==="GET"){let s=Object.fromEntries((t.data||[]).map(([i,l])=>[i,String(l)]));g({path:We(o.path,s),method:"GET",record:!0,reveal:!0})}else g({path:o.path+o.search,method:a,body:n,record:!0,reveal:!0})}});c("#address-form").addEventListener("submit",e=>{e.preventDefault();let t=_(V.value);g({path:t.path+t.search,method:"GET",record:!0,reveal:!0})});D.addEventListener("click",()=>{let e=V.value||r.path;g({path:_(e).path+_(e).search,method:"GET",record:!0,reveal:!0})});c("#preview-reload").addEventListener("click",()=>{g({path:r.path,method:r.method,record:!1})});c("#preview-back").addEventListener("click",Ke);c("#reset-project").addEventListener("click",()=>{Ye()});c("#clear-log").addEventListener("click",()=>{v.replaceChildren(Object.assign(document.createElement("p"),{className:"muted",textContent:"Waiting for the next request."}))});for(let e of document.querySelectorAll("[data-framework]"))e.addEventListener("click",()=>ze(e.dataset.framework));for(let e of document.querySelectorAll("[data-weblab-tab]"))e.addEventListener("click",()=>I(e.dataset.weblabTab));Fe.addEventListener("submit",e=>{if(e.preventDefault(),S==="delete"){Me();return}let t=Ne(m.value),o=qe(t);if(o){q(o),m.focus();return}if(S==="rename"&&t===r.currentFile){k();return}if(S==="rename"&&Object.hasOwn(r.files,t)){q("A file already exists at that path."),m.focus();return}if(S==="create"&&Object.hasOwn(r.files,t)){k(),Y(t);return}S==="create"?Ue(t):Ge(t)});c("#file-dialog-close").addEventListener("click",k);c("#file-dialog-cancel").addEventListener("click",k);m.addEventListener("input",()=>{H.hidden||q()});T.addEventListener("close",()=>{q(),m.value=""});T.addEventListener("click",e=>{e.target===T&&k()});z.addEventListener("keydown",e=>{(e.ctrlKey||e.metaKey)&&e.key==="Enter"&&(e.preventDefault(),D.click())});Qe();
