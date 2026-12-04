import"./route-chunk-HKRMAGTH.js";import{R as O}from"./route-chunk-LXYFV4GW.js";import"./route-chunk-WQM4PTVM.js";import"./route-chunk-FO3GJPQR.js";import"./route-chunk-3CMIR2OB.js";import"./route-chunk-JVVEHIWZ.js";import"./route-chunk-RBVVKGGE.js";import"./route-chunk-7B3XXHO2.js";import"./route-chunk-RYZ5O2BV.js";import{p as C}from"./route-chunk-CXSKOQPZ.js";import"./route-chunk-RLM37Q7M.js";import"./route-chunk-AI4LZGDW.js";import"./route-chunk-6IK3QHOX.js";import"./route-chunk-OISSLQ36.js";function S(e,a,o){let t=document.createElement("div"),s=document.createElement("button"),i=document.createElement("pre"),r=["go","rust","c"].includes(a);s.type="button",s.textContent=r?"Run example online":"Run example",i.className="example-output",i.setAttribute("aria-label","Example output"),i.setAttribute("role","status"),i.textContent="Output";let g=document.createElement("section");g.className="example-output-area";let f=document.createElement("strong");f.textContent="Output",g.append(f,i),e.append(t,s,g);let c="codefield.explorer.draft."+a+"."+o.id,u=o.code[a];try{u=localStorage.getItem(c)??u}catch{}let m,v=O(t,{language:a,surface:"example",value:u,label:o.name+" example",autoIndent:!0,onChange(p){try{localStorage.setItem(c,p)}catch{}m?.abort()}});return s.onclick=async()=>{if(!(r&&!confirm("Send this example to the online "+a+" runner?"))){m=new AbortController,s.disabled=!0,i.textContent="Running\u2026";try{let p=await C(a,v.getValue(),{signal:m.signal});i.textContent=[p.output,p.stderr,p.error,p.value].filter(x=>x!=null&&x!==""&&x!=="undefined").join(`
`)||"(no output)"}catch(p){i.textContent=p.message}finally{s.disabled=!1}}},{getValue:v.getValue,destroy(){m?.abort(),v.destroy()}}}var b=[{id:"array",name:"Arrays and lists",kind:"Data structure",about:"Ordered values accessed by position. Use them for scans, indexed lookup, and sequences.",cost:"Index lookup O(1); insertion in the middle is generally O(n).",ops:"Read by index, iterate, update an element, add or remove items. Fixed-size arrays and resizable lists have different rules.",code:{javascript:`const values = [4, 7, 4];
console.log(values[1]);
values.push(9);`,python:`values = [4, 7, 4]
print(values[1])
values.append(9)`,ruby:`values = [4, 7, 4]
p values[1]
values.push(9)`,go:`package main
import "fmt"
func main() {
 values := []int{4, 7, 4}
 fmt.Println(values[1])
 values = append(values, 9)
}`,rust:`fn main() {
 let mut values = vec![4, 7, 4];
 println!("{}", values[1]);
 values.push(9);
}`}},{id:"hash-table",name:"Maps and dictionaries",kind:"Data structure",about:"Associate keys with values to remember counts, indexes, or other evidence.",cost:"Hash-based lookup and insertion are typically O(1) on average, with O(n) space.",ops:"Insert, retrieve, check membership, update counts, and remove keys. Handle a missing key explicitly.",code:{javascript:`const counts = new Map();
counts.set("a", 1);
console.log(counts.get("a"));`,python:`counts = {"a": 1}
print(counts.get("a"))`,ruby:`counts = {"a" => 1}
p counts["a"]`,go:`package main
import "fmt"
func main() {
 counts := map[string]int{"a": 1}
 value, ok := counts["a"]
 fmt.Println(value, ok)
}`,rust:`use std::collections::HashMap;
fn main() {
 let mut counts = HashMap::new();
 counts.insert("a", 1);
 println!("{:?}", counts.get("a"));
}`}},{id:"string",name:"Strings",kind:"Data structure",about:"Text is a sequence of characters or encoded units. Indexing and iteration depend on the language.",cost:"Scanning all text takes O(n); copying or transforming text can allocate O(n) space.",ops:"Search, split, join, compare and transform text. Check Unicode semantics before treating an index as a character position.",code:{javascript:`const word = "hello";
console.log(word.toUpperCase());`,python:`word = "hello"
print(word.upper())`,ruby:`word = "hello"
puts word.upcase`,go:`package main
import ("fmt"; "strings")
func main() {
 word := "hello"
 fmt.Println(strings.ToUpper(word))
}`,rust:`fn main() {
 let word = "hello";
 println!("{}", word.to_uppercase());
}`}},{id:"binary-search",name:"Binary search",kind:"Algorithm",about:"Find a target or boundary by repeatedly discarding half of a sorted search space.",cost:"O(log n) comparisons on a random-access sorted sequence.",ops:"Define the search interval, compare a midpoint, and ensure the interval shrinks. Test empty inputs and absent targets.",code:{javascript:`const a = [1, 3, 5, 7];
let lo = 0, hi = a.length;
while (lo < hi) {
  const mid = Math.floor((lo + hi) / 2);
  if (a[mid] < 5) lo = mid + 1; else hi = mid;
}
console.log(lo);`,python:`a = [1, 3, 5, 7]
lo, hi = 0, len(a)
while lo < hi:
    mid = (lo + hi) // 2
    if a[mid] < 5: lo = mid + 1
    else: hi = mid
print(lo)`,ruby:`a = [1, 3, 5, 7]
lo, hi = 0, a.length
while lo < hi
  mid = (lo + hi) / 2
  if a[mid] < 5 then lo = mid + 1 else hi = mid end
end
p lo`,go:`package main
import ("fmt"; "sort")
func main() {
 a := []int{1, 3, 5, 7}
 fmt.Println(sort.SearchInts(a, 5))
}`,rust:`fn main() {
 let a = [1, 3, 5, 7];
 let index = a.partition_point(|x| *x < 5);
 println!("{}", index);
}`}},{id:"sliding-window",name:"Sliding window",kind:"Algorithm",about:"Maintain a contiguous range while moving its boundaries and updating a compact summary.",cost:"Often O(n) when each boundary advances at most n times; state depends on the problem.",ops:"For fixed windows, add the incoming item and remove the outgoing item. For variable windows, define when to shrink.",code:{javascript:`const a = [2, 5, 1, 7];
let sum = a[0] + a[1];
for (let i = 2; i < a.length; i++) {
 sum += a[i] - a[i - 2];
 console.log(sum);
}`,python:`a = [2, 5, 1, 7]
total = a[0] + a[1]
for i in range(2, len(a)):
    total += a[i] - a[i - 2]
    print(total)`,ruby:`a = [2, 5, 1, 7]
total = a[0] + a[1]
(2...a.length).each do |i|
 total += a[i] - a[i - 2]
 p total
end`,go:`package main
import "fmt"
func main() {
 a := []int{2, 5, 1, 7}
 sum := a[0]+a[1]
 for i:=2;i<len(a);i++ { sum += a[i]-a[i-2]; fmt.Println(sum) }
}`,rust:`fn main() {
 let a = [2, 5, 1, 7];
 let mut sum = a[0] + a[1];
 for i in 2..a.len() { sum += a[i] - a[i-2]; println!("{}", sum); }
}`}}];var h=e=>document.getElementById(e);function n(e,a){let o=document.createElement(e);return a!==void 0&&(o.textContent=a),o}function j(e,a){try{return JSON.parse(localStorage.getItem(e))??a}catch{return a}}var I=j("codefield.practice.v1",{}).attempts||{},P=new URLSearchParams(location.search),l=b.find(e=>e.id===P.get("skill"))||b[0],d=j("codefield.skill.language","javascript");l.code[d]||(d="javascript");var k=[],w;function E(){let e=h("skills");e.replaceChildren();let a=h("filter").value.toLowerCase();for(let o of b.filter(t=>(t.name+" "+t.kind).toLowerCase().includes(a))){let t=n("button",o.name);t.className="skill-choice",t.setAttribute("aria-pressed",String(o===l)),t.onclick=()=>{l=o,y()},e.append(t)}}function y(){E(),w?.destroy();let e=h("detail");e.replaceChildren(),e.append(n("small",l.kind),n("h2",l.name),n("p",l.about),n("h3","What you can do"),n("p",l.ops),n("h3","Cost and tradeoffs"),n("p",l.cost));let a=n("label","Example language");a.htmlFor="example-language";let o=n("select");o.id="example-language";for(let[c,u]of Object.entries({javascript:"JavaScript",python:"Python",ruby:"Ruby",go:"Go",rust:"Rust"})){let m=n("option",u);m.value=c,o.append(m)}o.value=d,o.onchange=()=>{d=o.value;try{localStorage.setItem("codefield.skill.language",JSON.stringify(d))}catch{}y()},e.append(a,o),w=S(e,d,l);let t=n("div");t.className="skill-actions";let s=n("button","Open example in Playground");s.type="button",s.onclick=()=>{try{sessionStorage.setItem("codefield.blocks.transfer",JSON.stringify({language:d,code:w.getValue()})),window.top.location.href="index.html?from=blocks"}catch{s.textContent="Copy the example above into Playground"}};let i=n("a","Build with blocks");i.href="visualization.html?language="+encodeURIComponent(d),t.append(s,i),e.append(t);let r=n("a","Explore matching problems \u2192");r.className="action",r.href="problem-trails.html?browse=1&topic="+encodeURIComponent(l.id),e.append(r);let g=k.filter(c=>c.tags.some(u=>u.slug===l.id)),f=g.filter(c=>I[c.slug]?.passed).length;e.append(n("p",f+" of "+g.length+" catalog problems with this topic have passing examples on this device."))}h("filter").oninput=E;y();try{let e=await fetch("catalog.json");if(!e.ok)throw Error();k=(await e.json()).questions;let a=new Map;for(let t of k)if(I[t.slug]?.passed)for(let s of t.tags)a.set(s.name,(a.get(s.name)||0)+1);let o=[...a].sort((t,s)=>s[1]-t[1]);if(!o.length)h("progress").append(n("p","Pass a problem\u2019s examples to start your activity chart."));else for(let[t,s]of o){let i=n("div");i.className="skill-stat",i.append(n("strong",t),n("small",s+" problem"+(s===1?"":"s")));let r=n("progress");r.max=o[0][1],r.value=s,r.setAttribute("aria-label",t+" "+s+" examples passed"),i.append(r),h("progress").append(i)}y()}catch{h("progress").append(n("p","Catalog unavailable. Your examples remain available."))}
