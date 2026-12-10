import{d as S,e as v,f as j,h as x,t as w}from"./route-chunk-2YWVE4MQ.js";import{a as b,b as y}from"./route-chunk-QTVYYLVT.js";import{c as d}from"./route-chunk-VIAO3ZUI.js";var M={javascript:{String:'"hello"',Number:"2",Boolean:"true",Array:"[1, 2, 3]",Object:'({name: "Ada"})',Set:"new Set([1, 2])",Map:"new Map()",BigInt:"2n",Symbol:'Symbol("tag")',Null:"null",Undefined:"undefined",Date:"new Date()",RegExp:"/a/",Function:"(x => x * 2)"},ruby:{String:'"hello"',Integer:"2",Float:"2.5",Array:"[1, 2, 3]",Hash:'{name: "Ada"}',Set:"Set[1, 2]",Boolean:"true",Symbol:":name",Range:"(1..3)",Regexp:"/a/",NilClass:"nil",Proc:"->(x) { x * 2 }",Time:"Time.now"},python:{String:'"hello"',Integer:"2",Float:"2.5",Boolean:"True",Array:"[1, 2, 3]",Hash:'{"name": "Ada"}',Set:"{1, 2}",Tuple:"(1, 2)",Range:"range(3)",Bytes:'b"abc"',NoneType:"None",Complex:"2j",FrozenSet:"frozenset([1, 2])"},cpp:{CppString:'std::string("hello")',CppVector:"std::vector<int>{1, 2, 3}",int:"2",double:"2.5",bool:"true",char:"'a'",map:"std::map<int,int>{{1, 2}}",set:"std::set<int>{1, 2}"},c:{String:'"hello"',int:"2",double:"2.5"},rust:{"&str":'"hello"',String:'String::from("hello")',Vec:"vec![1, 2, 3]",HashSet:"std::collections::HashSet::from([1, 2])",HashMap:"std::collections::HashMap::from([(1, 2)])",i32:"2_i32",f64:"2.5_f64",bool:"true",char:"'a'",Option:"Some(2)",Tuple:"(1, 2)"},csharp:{String:'"hello"',Int32:"2",Double:"2.5",Boolean:"true",Array:"new int[]{1, 2, 3}",List:"new List<int>{1, 2}",HashSet:"new HashSet<int>{1, 2}",Dictionary:"new Dictionary<string,int>()"},java:{String:'"hello"',Integer:"2",Double:"2.5",Boolean:"true",Array:"new int[]{1, 2, 3}",List:"List.of(1, 2)",Set:"Set.of(1, 2)",Map:'Map.of("x", 2)'},go:{string:'"hello"',int:"2",float64:"2.5",bool:"true",slice:"[]int{1, 2, 3}",array:"[2]int{1, 2}",map:'map[string]int{"x": 2}',rune:"'a'"},crystal:{String:'"hello"',Int32:"2",Float64:"2.5",Bool:"true",Array:"[1, 2, 3]",Hash:'{"x" => 2}',Tuple:"{1, 2}",Symbol:":name",Range:"(1..3)",Nil:"nil"},elixir:{String:'"hello"',Integer:"2",Float:"2.5",List:"[1, 2, 3]",Map:'%{name: "Ada"}',MapSet:"MapSet.new([1, 2])",Tuple:"{1, 2}",Atom:":name",Boolean:"true",Range:"1..3",Nil:"nil"}},C={c:"p {1}",javascript:"console.log({1});",python:"print({1})",ruby:"p {1}",rust:'println!("{:?}", {1});',cpp:'std::cout << {1} << "\\n";',java:"System.out.println({1});",csharp:"Console.WriteLine({1});",crystal:"p {1}",go:"fmt.Println({1})",elixir:"IO.inspect({1})"},A={c:"strlen({1})",javascript:"({1}).length",python:"len({1})",ruby:"({1}).length",rust:"({1}).len()",cpp:"({1}).size()",java:"({1}).length()",csharp:"({1}).Length",crystal:"({1}).size",go:"len({1})",elixir:"String.length({1})"},O={c:"int {1} = {2};",javascript:"let {1} = {2};",rust:"let mut {1} = {2};",cpp:"auto {1} = {2};",java:"var {1} = {2};",csharp:"var {1} = {2};",go:"{1} := {2}"};function c(r,s,u,i=[],o=""){return{group:r,name:s,pattern:u,inputs:i,tip:o}}function z(r,s={},u={}){let i=new Map,o=t=>i.set(t.group+" / "+t.name,t);o(c("Program","Print",C[r],["value"])),o(c("Program","Variable",O[r]||"{1} = {2}",["name","value"])),o(c("Program","If",{python:`if {1}:
  {2}`,ruby:`if {1}
  {2}
end`,crystal:`if {1}
  {2}
end`,elixir:`if {1} do
  {2}
end`,go:`if {1} {
  {2}
}`,rust:`if {1} {
  {2}
}`}[r]||`if ({1}) {
  {2}
}`,["condition","body"])),o(c("Transform","Compare","({1} > {2})",["left","right"])),o(c("Transform","Length",A[r],["value"],"Measure the length of a text value.")),o(c("Transform","Add","({1} + {2})",["left","right"])),o(c("Transform","Multiply","({1} * {2})",["left","right"])),o(c("Program","Custom expression","value")),o(c("Functions","Call a function","{1}({2})",["function name","arguments"],"Use a built-in, imported or user-defined function. Nest another call in the arguments socket."));for(let{name:t,inputs:e,signature:n}of d(r)){let a=t+"("+e.map((p,m)=>"{"+(m+1)+"}").join(", ")+")";o(c("Functions",t,a,e,n))}for(let[t,e]of Object.entries(M[r]))o(c("Values",t,e));function l(t,e,n={},a=!1){let p=a?["arguments"]:["receiver","arguments"],m=a?t+"."+e+"({1})":"({1})."+e+"({2})";n.kind==="property"&&(p=["receiver"],m="({1})."+e),r==="ruby"&&a&&(m=t+'.public_send("'+e+'"{1})',p=[", argument(s)"]),r==="ruby"&&!/^[a-z_]\w*[!?=]?$/i.test(e)&&(m='({1}).public_send("'+e+'"{2})',p=["receiver",", argument(s)"]),o(c(t,e,m,p,n.description||n.signature||""))}let h={javascript:b,rust:S,cpp:v,python:j}[r]||{};for(let[t,e]of Object.entries(h))for(let n of e)l(t,n.name||n,n);if(r==="javascript"){for(let[t,e]of Object.entries(y))for(let n of e){let a=c(t+" static",n.name,t+"."+n.name+"({1})",["arguments"],n.description);o(a)}for(let t of["String","Array","Number","Map","Set","Object","Date","RegExp","Boolean","BigInt","Symbol","Promise","Function","ArrayBuffer","DataView","Uint8Array"])for(let[e,n]of Object.entries(Object.getOwnPropertyDescriptors(globalThis[t].prototype)))e==="constructor"||i.has(t+" / "+e)||l(t,e,{kind:typeof n.value=="function"?"method":"property"})}for(let t of x[r].docs){let[e,n]=t.name.replace(/\(\)$/,"").split(/[.#]/);n&&!i.has(e+" / "+n)&&l(e,n,t,["elixir","go"].includes(r)||e==="Console")}if(r==="ruby")for(let[t,e]of Object.entries(s)){let[n,a]=t.split("#");a&&l(n,a.replace(/^3D/,"="),e)}for(let t of{go:["fmt","strings","slices","maps","strconv"],elixir:["String","Enum","Map","MapSet","IO"]}[r]||[])for(let e of w(r,"",0,{receiver:t,chain:[],prefix:""}))l(t,e.label,{},!0);for(let[t,e]of Object.entries({java:{String:"substring toUpperCase toLowerCase trim split contains",List:"size get contains indexOf",Set:"size contains",Map:"size get containsKey"},csharp:{String:"Substring ToLower Trim Contains Split",List:"Add Contains IndexOf Clear",HashSet:"Add Contains Remove",Dictionary:"ContainsKey Clear"},crystal:{String:"upcase downcase chars split reverse strip",Array:"size reverse sum first last",Hash:"keys values size"}}[r]||{}))for(let n of e.split(" "))l(t,n);for(let[t,e]of Object.entries(u)){let n=t.replace(/ static$/,"");i.has("Values / "+n)||o(c("Values",n,n,[],"Type or module reference"));for(let[a,p]of Object.entries(e))i.has(t+" / "+a)||(p==="static"?o(c(t,a,n+'.public_send("'+a+'"{1})',[", argument(s)"])):l(n,a,{kind:p}))}return[...i.values()]}function F(r,s){function u(o){return o.pattern.replace(/\{([1-9])\}/g,(f,l,h)=>{let t=o.slots[Number(l)-1],e=t&&typeof t=="object"?u(t):t??f,n=o.pattern.slice(0,h).split(`
`).at(-1);return/^\s+$/.test(n)?e.replace(/\n/g,`
`+n):e})}let i=r.map(u).join(`
`);if(s==="c")return`#include <stdio.h>
#include <stdlib.h>
#include <string.h>
int main(void) {
`+g(i)+`
}`;if(s==="rust")return`fn main() {
`+g(i)+`
}`;if(s==="cpp")return`#include <iostream>
#include <string>
#include <vector>
#include <map>
#include <set>
int main() {
`+g(i)+`
}`;if(s==="java")return`import java.util.*;
class Main {
  public static void main(String[] args) {
`+g(g(i))+`
  }
}`;if(s==="csharp")return`using System;
using System.Collections.Generic;
`+i;if(s==="go"){let o=["fmt","strings","maps","slices","strconv"].filter(f=>new RegExp("\\b"+f+"\\.").test(i));return`package main
`+(o.length?"import ("+o.map(f=>'"'+f+'"').join("; ")+`)
`:"")+`func main() {
`+g(i)+`
}`}return s==="ruby"&&/\bSet\b/.test(i)?`require "set"
`+i:i}function g(r){return r.split(`
`).map(s=>"  "+s).join(`
`)}function N(r){return{...r,slots:r.inputs.map(s=>({value:"2",receiver:'"hello"',left:"2",right:"3",name:"result"})[s]||"")}}export{z as a,F as b,N as c};
