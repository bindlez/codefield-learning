import{b as vt}from"./route-chunk-RSRF2DHX.js";import{a as Ee,b as At,c as Tt,d as $t}from"./route-chunk-TAMVP5LF.js";import{b as Nt}from"./route-chunk-PFOJD73C.js";import{a as Ve}from"./route-chunk-X4VZY6HD.js";import{a as We,c as De,e as xt,g as kt,h as $e,j as Ct,l as Et}from"./route-chunk-BKBFXE2N.js";import{e as St}from"./route-chunk-HDECBSD5.js";import"./route-chunk-2JVCHER4.js";import"./route-chunk-OS6GHI4A.js";import"./route-chunk-7VZHHAMM.js";import{a as be}from"./route-chunk-5CYGPFPY.js";import"./route-chunk-4MRLGGVO.js";import{a as Lt}from"./route-chunk-VO34THW7.js";import"./route-chunk-CFP7HAXN.js";import"./route-chunk-DZK5AXYO.js";import{S as de}from"./route-chunk-6B3AWERG.js";import"./route-chunk-WQM4PTVM.js";import"./route-chunk-FO3GJPQR.js";import"./route-chunk-3CMIR2OB.js";import{b as Ue,c as wt}from"./route-chunk-JVVEHIWZ.js";import{g as Ae,v as Te}from"./route-chunk-C73HCXLN.js";import"./route-chunk-RYZ5O2BV.js";import"./route-chunk-7B3XXHO2.js";import{c as Ne,e as yt,m as te,n as ke,o as Ce,p as ie}from"./route-chunk-WB2CA2DO.js";import"./route-chunk-RLM37Q7M.js";import"./route-chunk-PABG3IBB.js";import{e as Le,f as bt}from"./route-chunk-57OBRLRB.js";import"./route-chunk-OISSLQ36.js";var _e={welcome:["Run and observe","A program is a sequence of instructions. Text values contain characters, while numbers support arithmetic. Use your language\u2019s output function to display each value.","Predict the output first, then run your program. Change one value and observe the difference."],"reading-code":["Follow state","Read statements in order. For an assignment, evaluate the expression using the current values, then update the name. A comparison produces a true or false result.","Make a two-column table of names and values. Update it after each assignment and compare it with the output."],"values-types":["Represent information","A value has a type that determines which operations are available. Strings represent text, numbers represent quantities, and booleans represent decisions.","Identify the type of each input. Try an empty string, zero, and a multi-digit number. Check how your language converts numbers to text."],"functions-scope":["Name a reusable operation","A function receives inputs through parameters and can return a result. Local names belong to the function\u2019s scope, while a return value lets the caller use the result.","Trace a call by matching each argument to its parameter. Distinguish printing inside the function from returning a value."],"arrays-loops":["Visit a sequence","An ordered collection stores values at positions. A loop visits elements or indices, and an accumulator stores the result built so far.","Trace the accumulator before and after each item. Test one item and an empty collection where supported."],"objects-maps":["Associate keys and values","A map connects each key to a value. For counting, use the current count or a default of zero, then add one.","Write the map after each word. Check a missing key and repeated keys, and identify how your language provides a default."],"strings-regex":["Work with text","A string is a sequence of text. To extract digits, examine each character and keep those satisfying the digit test. Representation and Unicode behavior vary by language.","Trace the chosen characters in order. Check no digits, consecutive digits, and leading zeros."],"hash-maps":["Remember what you have seen","A set supports membership checks. Scan the input and check membership before adding an item to detect the first repeat.","Trace the set after each item. Check an input with no repeats and one where the first two values match."],"two-pointers":["Maintain a search range","On sorted data, compare the values at both ends with the target. If the sum is too small, advance the left pointer. If too large, move the right pointer.","Record both pointers and the sum on each iteration. Explain why the discarded pair cannot be the answer."],"sliding-window":["Reuse work between ranges","Maintain an aggregate for a contiguous range. When a fixed-size window moves, subtract the value leaving and add the value entering.","Write the first window and its total, then update it one position at a time. Compare the result with recomputing each window."],"binary-search":["Halve a sorted search space","Maintain bounds that describe where the answer can still be. Compare the middle element and discard the half that cannot contain the target.","Trace the bounds on a found target and a missing target. Decide whether the upper bound is inclusive and keep that convention throughout."],recursion:["Solve a smaller instance","A recursive function calls itself with a smaller input. A base case ends the chain, and each return combines the smaller result.","Draw the call stack down to the base case, then trace return values in reverse order."],"dynamic-programming":["Reuse smaller answers","Define what each state means, specify base cases, and compute a state from previously solved states. The order must make dependencies available.","Write the first few states by hand and explain each transition. Check the smallest permitted input."],"trees-graphs":["Explore connected data","A graph contains vertices and edges. A queue explores nearby vertices first, and a visited set prevents revisiting nodes in cycles.","Draw the queue and visited set after each step. Include a disconnected vertex and an edge back to an earlier vertex."],complexity:["Measure how work grows","Time complexity describes how work changes with input size. Space complexity describes additional memory. Count loop iterations and account for nested operations.","Compare counts for two input sizes and explain which operation dominates. Separate input storage from additional memory."],"debugging-tests":["Test a claim","A useful test specifies an input and expected behavior. Compare observed output with that expectation, then isolate the first point where state differs.","Test a normal example, an edge case, and a case with no matches. Use the execution view or output to locate an incorrect step."]};var rn={"go-lab-0":{title:"Explore shared slice storage",steps:[["Create a slice","a := []int{1, 2, 3}","a \u2192 [1, 2, 3]"],["Take a view","b := a[1:]",`a \u2192 [1, 2, 3]
b \u2192     [2, 3]`],["Update the view","b[0] = 9",`a \u2192 [1, 9, 3]
b \u2192     [9, 3]`],["Copy to isolate","c := append([]int(nil), b...)",`a \u2192 [1, 9, 3]
b \u2192     [9, 3]
c \u2192     [9, 3]  (separate storage)`]]},"go-lab-1":{title:"Follow the receiver",steps:[["Create stock","var s Stock","s.Count = 0"],["Call Add","s.Add(3)","Go passes &s to the pointer receiver"],["Update shared state","s.Count += 3","s.Count = 3"]]},"go-lab-2":{title:"Follow a reader",steps:[["Supply input",'strings.NewReader("red\\nblue")',"Reader \u2192 red \u21B5 blue"],["Scan","scanner.Scan()","Scanner \u2192 red"],["Scan again","scanner.Scan()","Scanner \u2192 blue"],["Finish","scanner.Err()","Check the error after scanning ends"]]},"go-lab-3":{title:"Trace a parse result",steps:[["Valid zero",'strconv.Atoi("0")',"value = 0   error = nil"],["Invalid input",'strconv.Atoi("x")',"value = 0   error \u2260 nil"],["Branch on error","if err != nil","Handle the error before using the value"]]},"go-lab-4":{title:"Trace a channel pipeline",steps:[["Start","make(chan int)","producer \u2192 channel \u2192 receiver"],["Send","out <- 4","producer waits until receiver is ready"],["Receive","v := <-out","receiver gets 4"],["Close","close(out)","range exits after all sent values are received"]]}};function jt(e){let t=rn[e];if(!t)return null;let n=document.createElement("section");n.className="go-visual lesson-section";let o=document.createElement("h3");o.textContent=t.title;let s=document.createElement("div");s.className="go-visual-tabs";let a=document.createElement("pre");a.setAttribute("aria-live","polite");let i=document.createElement("code"),r=[];function c(l){let d=t.steps[l];i.textContent=d[1],a.textContent=d[2],r.forEach((h,u)=>h.setAttribute("aria-pressed",String(u===l)))}return t.steps.forEach(([l],d)=>{let h=document.createElement("button");h.type="button",h.textContent=l,h.onclick=()=>c(d),r.push(h),s.append(h)}),n.append(o,s,i,a),c(0),n}var Fe={ruby:()=>import("./route-chunk-EWBDYYFO.js").then(e=>e.rubyPack),"ruby-mastery":()=>import("./route-chunk-6YMKKO4E.js").then(e=>e.rubyMasteryPack),rails:()=>import("./route-chunk-F757BXHB.js").then(e=>e.railsPack),rust:()=>import("./route-chunk-75MP4Y2D.js").then(e=>e.rustPack),"rust-mastery":()=>import("./route-chunk-OBGBAPYL.js").then(e=>e.rustMasteryPack),go:()=>import("./route-chunk-P5L4LLQI.js").then(e=>e.goPack)},Jn=Object.keys(Fe);function Ge(e){return Object.hasOwn(Fe,e)}function Rt(e){let t=Fe[e];return t?t().then(St):Promise.resolve(null)}function je(e){if(!e)return{show(){},hide(){}};e.className="method-card-host";let t=document.createElement("aside");t.className="method-card",t.hidden=!0,t.setAttribute("aria-label","Method guide");let n=document.createElement("div");n.className="method-card-head";let o=document.createElement("strong"),s=document.createElement("button");s.type="button",s.className="text-button",s.textContent="\u2715",s.setAttribute("aria-label","Close method guide"),s.onclick=()=>{t.hidden=!0},n.append(o,s);let a=document.createElement("code");a.className="method-card-signature";let i=document.createElement("p"),r=document.createElement("pre"),c=document.createElement("small");return t.append(n,a,i,r,c),e.append(t),{show(l){if(!l){t.hidden=!0;return}o.textContent=`${l.owner?`${l.owner}.`:""}${l.name}`,a.textContent=l.signature,i.textContent=l.description,r.textContent=l.example,c.textContent=l.returns?`Returns ${l.returns}`:"",t.hidden=!1},hide(){t.hidden=!0}}}var Ot="codefield.notebook.v1";function cn(){try{let e=JSON.parse(localStorage.getItem(Ot)||"{}");return e&&typeof e=="object"?e:{}}catch{return{}}}function Pt({onAsk:e}={}){let t=cn(),n=null,o=null,s="",a="",i="javascript",r="javascript",c="",l=()=>r==="javascript"?c:c+":"+r,d=0,h=document.createElement("div");h.className="notebook-backdrop",h.hidden=!0;let u=document.createElement("aside");u.className="notebook",u.hidden=!0,u.setAttribute("aria-label","Code notebook"),u.innerHTML=`
    <header class="notebook-head">
      <div class="notebook-heading"><p class="eyebrow">CODE NOTEBOOK</p><strong id="notebook-title">Example</strong></div>
      <button type="button" class="coach-icon" id="notebook-close" aria-label="Close notebook">\u2715</button>
    </header>
    <div class="notebook-body">
      <label>Language <select id="notebook-language" aria-label="Notebook language"></select></label><div id="notebook-editor"></div>
      <div id="notebook-method-card" class="method-card-host"></div>
      <div class="notebook-actions">
        <button type="button" class="run" id="notebook-run">\u25B6 &nbsp;Run</button>
        <button type="button" class="outline" id="notebook-ask">Ask coach</button>
        <button type="button" class="text-button" id="notebook-reset">Reset example</button>
        <span class="run-hint" id="notebook-status" role="status"></span>
      </div>
      <pre class="notebook-output" id="notebook-output" role="log" hidden></pre>
    </div>`,document.body.append(h,u);let m=k=>u.querySelector(k),b=m("#notebook-title"),p=m("#notebook-output"),x=m("#notebook-status"),N=()=>{!n||!s||(t[l()]=n.getValue(),clearTimeout(d),d=setTimeout(()=>{try{localStorage.setItem(Ot,JSON.stringify(t))}catch{}},250))},f=()=>{N(),u.hidden=!0,h.hidden=!0,u.classList.remove("open"),document.body.classList.remove("notebook-open")},T=()=>{u.hidden=!1,h.hidden=!1,u.classList.add("open"),document.body.classList.add("notebook-open")},g=(k,C="Example",w="javascript")=>{n&&(N(),n.destroy(),n=null),s=C,c=C,a=String(k??""),i=w,r=w,m("#notebook-language").value=r,b.textContent=C,m("#notebook-method-card").replaceChildren(),o=je(m("#notebook-method-card")),p.hidden=!0,p.textContent="",x.textContent="Fresh worker \xB7 autocomplete on",T(),$(),n.focus()};function $(){n?.destroy(),n=de("#notebook-editor",{language:r,surface:"notebook",value:t[l()]??(r===i?a:""),label:`${c} notebook editor`,tokenize:ke[r],autoIndent:!0,complete:k=>Te(r,n?.getValue()||"",n?.getCaret()||0,k),onSelection:(k,C)=>{if(!n||r!=="javascript")return;let w=C?Ne(n.getValue(),n.getCaret(),"javascript",C.receiver,C.chain):null;o.show(Ae(k,w?.type||""))},onChange:()=>{o.hide(),N()}})}return Ce(m("#notebook-language")),m("#notebook-language").onchange=k=>{N(),r=k.target.value,$(),x.textContent=te[r],p.hidden=!0},m("#notebook-run").onclick=async()=>{if(!n)return;let k=m("#notebook-run");k.disabled=!0,p.hidden=!1,p.classList.remove("error"),p.textContent="Running\u2026";let C=await ie(r,n.getValue());p.textContent=C.ok?[C.output,C.value&&C.value!=="undefined"?`\u21D2 ${C.value}`:""].filter(Boolean).join(`
`)||"(no output)":`${C.error||"The example failed."}${C.output?`
${C.output}`:""}`,p.classList.toggle("error",!C.ok),x.textContent=C.ok?"Ran in a fresh worker":"Read the error, then edit",k.disabled=!1},m("#notebook-ask").onclick=()=>{n&&e?.({code:n.getValue(),title:s})},m("#notebook-reset").onclick=()=>{n&&(n.setValue(r===i?a:""),delete t[l()],N(),p.hidden=!0,p.textContent="",x.textContent="Example restored")},m("#notebook-close").onclick=f,h.onclick=f,document.addEventListener("keydown",k=>{k.key==="Escape"&&!u.hidden&&f()}),{open:g,close:f,isOpen:()=>!u.hidden,getLanguage:()=>r,getValue:()=>n?n.getValue():"",getTitle:()=>s,getEditor:()=>n}}function qt(e,t=400){return String(e??"").trim().slice(0,t)}function It(e,t){let n=String(e||"");for(let o of Array.isArray(t)?t:[]){let s=qt(o?.match,120);if(s&&n.includes(s))return qt(o.text,400)}return""}function ln(e,t,n){return String(e||"").split(`
`).map((o,s)=>({index:s+1,text:o.trim()})).filter(o=>o.text&&!/^[})\]?,;]+$/.test(o.text)&&!o.text.startsWith("//")).slice(0,Math.min(8,n)).map(o=>({line:o.index,code:o.text,variables:[],event:"line",result:void 0,note:It(o.text,t)}))}function Ke(e,t=[],{notes:n=[],limit:o=12}={}){let s=String(e??""),a=s.split(`
`),i=Math.max(3,Math.min(20,Number(o)||12)),r=(Array.isArray(t)?t:[]).filter(u=>Number.isInteger(u?.line)&&u.line>=1&&u.line<=a.length),c=[],l=new Set;for(let u of r)if(!l.has(u.line)){if(c.length>=i)break;l.add(u.line),c.push(u)}let d=r.at(-1);if(d&&c.length&&!c.some(u=>u.line===d.line)&&(c[c.length-1]=d),!c.length)return{code:s,lines:a,beats:ln(s,n,i),stepCount:0,source:"code"};let h=c.map((u,m)=>{let b=a[u.line-1]||"",p=(Array.isArray(u.variables)?u.variables:[]).filter(x=>x&&x.name&&!String(x.name).startsWith("__")).slice(0,12).map(x=>({name:String(x.name),value:String(x.value??"")}));return{line:u.line,code:b.trim(),variables:p,event:u.event||"line",result:u.result,note:It(b,n),index:m}});return{code:s,lines:a,beats:h,stepCount:r.length,source:"trace"}}function Mt(e,t,n=2){let o=Array.isArray(t)?t:[],s=Number(e?.line)||1,a=Math.max(1,s-n),i=Math.min(o.length,s+n),r=[];for(let c=a;c<=i;c+=1)r.push({line:c,text:o[c-1]||"",active:c===s});return r}function M(e,t,n){let o=document.createElement(e);return t&&(o.className=t),n!==void 0&&(o.textContent=n),o}function ye(e,t,n){let o=M("button",t,e);return o.type="button",o.addEventListener("click",n),o}function un(e){return e.event==="return"?e.result===void 0?"return":`returns ${e.result}`:e.event==="condition"?e.result===void 0?"conditional branch":`condition is ${e.result}`:"assignment"}function Bt(e,{lesson:t,config:n,language:o="javascript"}={}){if(!e||!n||o!=="javascript")return null;let s=n.code,a=null,i=Ke(s,[],{notes:n.notes}),r=0,c=0,l=0;e.replaceChildren();let d=M("section","tw");d.setAttribute("aria-label",`Trace walkthrough: ${n.title}`);let h=M("header","tw-head"),u=M("div");u.append(M("p","tw-kicker","TRACE WALKTHROUGH"),M("h2","tw-title",n.title));let m=M("span","tw-status","Preparing the trace\u2026");h.append(u,m);let b=M("p","tw-intro",n.intro),p=M("div","tw-player"),x=M("div","tw-narrative"),N=M("div","tw-controls"),f=ye("\u2190 Previous","tw-quiet",()=>L(-1)),T=ye("\u25B6 Play","tw-play",()=>U()),g=ye("Next \u2192","tw-quiet",()=>L(1)),$=M("span","tw-counter","");N.append(f,T,g,$);let k=M("p","tw-step-title",""),C=M("p","tw-step-note",""),w=M("div","tw-vars"),O=M("p","tw-event","");x.append(N,k,O,w,C);let H=M("div","tw-focus"),B=M("p","tw-focus-label","CODE AT THIS BEAT"),y=M("pre","tw-code");H.append(B,y),p.append(x,H);let q=document.createElement("details");q.className="tw-edit",q.open=!0,q.append(M("summary",void 0,"Edit at this beat \u2014 then trace your own code"));let P=M("div","tw-editor-host"),G=M("div","tw-actions"),A=ye("Run code","tw-quiet",()=>Q()),V=ye("Trace my edit","tw-primary",()=>X(a?.getValue()||s,!0)),F=ye("Restore the walkthrough","tw-quiet",()=>{a?.setValue(s),X(s,!0)});G.append(A,V,F);let z=M("pre","tw-output");z.hidden=!0,q.append(P,G,z),d.append(h,b,p,q),e.append(d);function S(R){y.replaceChildren();for(let se of Mt(R,i.lines,3)){let J=M("span","tw-code-line"+(se.active?" is-active":"")),K=M("i","tw-line-number",String(se.line)),ue=M("code",void 0,se.text||" ");J.append(K,ue),y.append(J)}}function I(){let R=i.beats[r];if(!R){k.textContent="No beats yet",C.textContent="Edit the code and choose Trace my edit.";return}if(k.textContent=`Step ${r+1} of ${i.beats.length} \xB7 line ${R.line}`,O.textContent=un(R),w.replaceChildren(),!R.variables.length)w.append(M("span","tw-var tw-var--empty","No named values at this step"));else for(let se of R.variables){let J=M("span","tw-var");J.append(M("b",void 0,se.name),document.createTextNode(" = "),M("code",void 0,se.value)),w.append(J)}C.textContent=R.note||"Read this line, predict what changes, then move to the next beat.",$.textContent=`${r+1} / ${i.beats.length}`,f.disabled=r===0,g.disabled=r>=i.beats.length-1,T.disabled=i.beats.length<2,S(R)}function L(R){i.beats.length&&(r=Math.max(0,Math.min(i.beats.length-1,r+R)),c&&(clearInterval(c),c=0,T.textContent="\u25B6 Play"),I())}function U(){if(c){clearInterval(c),c=0,T.textContent="\u25B6 Play";return}i.beats.length<2||(r>=i.beats.length-1&&(r=0),T.textContent="\u275A\u275A Pause",c=setInterval(()=>{if(r>=i.beats.length-1){clearInterval(c),c=0,T.textContent="\u21BB Replay";return}r+=1,I(),T.textContent="\u275A\u275A Pause"},2600))}async function X(R,se=!1){let J=++l;clearInterval(c),c=0,T.textContent="\u25B6 Play",m.textContent="Tracing\u2026",z.hidden=!0;let K=null,ue="";try{let{instrumentPracticeJavaScript:ze}=await import("./route-chunk-SEETZNGX.js"),an=ze(R,!0),He=await ie("javascript",an.code);if(J!==l||!e.isConnected)return;He.ok?K=Lt(String(He.output||"").split(/\r?\n/),"javascript",R):ue=He.error||"The program failed."}catch(ze){ue=ze.message}J!==l||!e.isConnected||(i=Ke(R,K?.steps||[],{notes:n.notes}),r=se?0:Math.min(r,Math.max(0,i.beats.length-1)),m.textContent=i.source==="trace"?`${i.beats.length} beats from ${i.stepCount} real trace steps`:ue?`Code-only beats \xB7 ${ue}`:"Code-only beats \xB7 no trace steps were reported",I())}async function Q(){if(!a)return;A.disabled=!0,z.hidden=!1,z.textContent="Running\u2026";let R=await ie("javascript",a.getValue());A.disabled=!1,z.textContent=R.ok?[R.output,R.value!==void 0&&R.value!=="undefined"?`\u21D2 ${R.value}`:""].filter(Boolean).join(`
`)||"(no output)":`${R.error||"The program failed."}${R.output?`
${R.output}`:""}`,m.textContent="Your run. Trace my edit shows this version step by step."}return a=de(P,{language:"javascript",surface:"trace-walkthrough",value:s,label:`${t?.title||n.title} trace walkthrough editor`,tokenize:yt,autoIndent:!0,onChange:()=>{z.hidden=!0,m.textContent="Edited \u2014 trace this version to see its values."}}),I(),X(s),{get plan(){return i},destroy(){l+=1,clearInterval(c),a?.destroy(),e.replaceChildren()}}}var dn={"arrays-loops":{title:"Watch the total change",intro:"This is the same loop from the lesson, paused at each real step. Predict the next value of total before you press Next. At any beat you can edit the code and trace your own version.",notes:[{match:"let total = 0",text:"The accumulator starts at zero. Everything the loop adds is measured from this identity."},{match:"for (let i = 0",text:"The loop visits one index per pass. The bound is the only thing protecting you from reading past the end."},{match:"total = total + nums[i]",text:"Read the right side first: the old total plus the current value. Only then is the new value stored back into total."},{match:"console.log(total)",text:"The print happens after the loop has finished. At this point total is the answer for the whole list."}]},"hash-maps":{title:"Trade a nested scan for a lookup",intro:"The one-pass version keeps a Map of what it has already seen. Step through it and ask, at each beat, what the partner value is and whether it is already in the Map.",notes:[{match:"const seen = new Map()",text:"An empty Map is the memory of the scan. Keys are values, values are indexes."},{match:"const partner = target - nums[i]",text:"The current value needs exactly one partner. Computing it turns a search into a single lookup."},{match:"if (seen.has(partner))",text:"This check answers \u201Chave I already met the partner?\u201D without scanning the array again."},{match:"seen.set(nums[i], i)",text:"The current value is recorded after the check, so a value cannot pair with itself."}]},"binary-search":{title:"Halve the range, one bound at a time",intro:"Watch lo, hi, and mid move. Before each Next, decide which half can be discarded. The invariant is that the answer, if it exists, is always inside lo through hi.",notes:[{match:"let lo = 0",text:"The search starts with both bounds inclusive: the whole array is still possible."},{match:"while (lo <= hi)",text:"The loop continues while at least one index remains. Equality still needs one check."},{match:"const mid = lo + Math.floor",text:"Compute the middle from the current window, not from zero. This form also avoids overflow in other languages."},{match:"if (nums[mid] < target) lo = mid + 1",text:"A too-small middle discards itself and everything left of it. One line removes half the remaining range."},{match:"else hi = mid - 1",text:"A too-large middle discards itself and everything right of it. The bounds stay inclusive."},{match:"console.log(found)",text:"A break leaves the loop with the index; an exhausted range leaves -1."}]}};function pn(e){return(Array.isArray(e?.sections)?e.sections:[]).filter(o=>o?.type==="code"&&o.runnable!==!1&&String(o.code||"").trim()).at(-1)?.code||""}function zt(e){let t=dn[e?.id];if(!t)return null;let n=pn(e);return n?{...t,code:n}:null}function j(e,t,n){let o=document.createElement(e);return t&&(o.className=t),n!==void 0&&(o.textContent=n),o}function Re(e){let t=String(e??"").replace(/\r\n?/g,`
`).replace(/\n+$/,"");return t?t.split(`
`):[]}function Je(e,t=7){let n=Re(e);return n.length?n.length<=t?n.map(o=>o||"(blank line)"):[...n.slice(0,t).map(o=>o||"(blank line)"),`+${n.length-t} more lines`]:["(no output)"]}function Ye(e,t=120){let n=String(e??"").replace(/\s+/g," ").trim();return n.length>t?n.slice(0,t-1)+"\u2026":n}function Ht(e){let t=Re(e).filter(n=>n.trim());return t.length<=1?Ye(e):t.slice(0,3).map(n=>Ye(n,60)).join(" / ")+(t.length>3?" / \u2026":"")}function mn(e={}){let t=["output","contains","regex","self"].includes(e.kind)?e.kind:"self";if(t==="output")return{kind:t,lines:Re(e.value),text:String(e.value??""),label:"the expected output"};if(t==="contains"){let n=Array.isArray(e.values)?e.values.map(String):[];return{kind:t,lines:n,text:n.join(" \xB7 "),label:"output containing "+(n.join(" and ")||"the required values")}}return t==="regex"?{kind:t,lines:[],text:`/${e.pattern||""}/${e.flags||""}`,label:`output matching /${e.pattern||""}/${e.flags||""}`}:{kind:t,lines:[],text:"",label:"your own review"}}function Wt(e){let t=Math.max(0,e.length-1);for(;t>0&&e[t]?.event==="end";)t-=1;return t}function Dt(e,t){let n=Array.isArray(e?.steps)?e.steps:[];return n.length?Ue({source:t,steps:n,index:Wt(n)}):null}function Vt(e){if(!e||e.empty)return"";let t=String(wt(e)||"").trim();if(t&&!/^Run (?:started|finished)\.?$/i.test(t)&&!/^On line \d+/i.test(t))return t.endsWith(".")?t:t+".";let n=String(e.story||"").replace(/^Line\s+\d+:\s*/i,"").trim();return!n||/^(?:started solution|recording (?:started|ended)|no tracked value changed|line (?:begins|ended)|run (?:started|finished))/i.test(n)?"":n.endsWith(".")?n:n+"."}function hn(e,t){let n=Array.isArray(e?.steps)?e.steps:[];if(!n.length)return null;let o=Wt(n);for(let s=o;s>=0;s-=1){let a=Ue({source:t,steps:n,index:s});if(Vt(a))return a}return Dt(e,t)}function gn(e){return Vt(e)}function fn(e,t){let n=e?.error||(typeof t=="string"&&t?{message:t}:null);if(!n)return"";let o=String(n.type||"").trim(),s=String(n.message||"").trim(),a=Number.isInteger(e?.error?.line)?e.error.line:null,i=a?` on line ${a}`:"",r=o&&s?`The run stopped${i}: ${o}: ${s}`:s?`The run stopped${i}: ${s}`:`The run stopped${i} before it finished.`;return/[.!?]$/.test(r)?r:r+"."}function bn({model:e,trace:t,error:n,expected:o,actual:s,passed:a}){if(n)return fn(t,n);let i=gn(e),r=s?`The program printed ${Ht(s)}.`:"The program finished without printing anything.";if(a===!0)return[i?/printed/i.test(i)?i:`${i} ${r}`:r,o.kind==="self"?"The checkpoint ran.":"That matches the expected output."].filter(Boolean).join(" ");if(a===!1){let c=o.kind==="output"?o.lines.length?o.lines.map(d=>Ye(d,70)).join(" / "):"(no output)":o.label,l=s?`the run printed ${Ht(s)} instead`:"it printed nothing";return[i,`Expected ${c}; ${l}.`].filter(Boolean).join(" ")}return[i||r,"Compare it with the goal in the prompt."].filter(Boolean).join(" ")}function Ut(e,t,n,o,s){let a=j("div","cpr-cell "+t);return a.style.setProperty("--row",String(o)),s&&a.setAttribute("aria-label",s),n===""&&a.classList.add("is-blank"),a.textContent=n||" ",e.append(a),a}function _t(e){if(!e)return null;e.replaceChildren();let t=j("section","cpr");t.hidden=!0,t.setAttribute("aria-label","Checkpoint expected versus actual replay");let n=j("header","cpr-head"),o=j("div","cpr-head-copy"),s=j("p","cpr-kicker","CHECKPOINT REPLAY"),a=j("strong","cpr-title","Expected vs actual");o.append(s,a);let i=j("div","cpr-badges"),r=j("span","cpr-milestone"),c=j("span","cpr-verdict","REVIEW");i.append(r,c),n.append(o,i);let l=j("div","cpr-body"),d=j("div","cpr-grid"),h=j("p","cpr-caption");h.setAttribute("aria-live","polite");let u=j("div","cpr-meta");l.append(d,h,u),t.append(n,l),e.append(t);function m(f,T,g,$,k){if(d.replaceChildren(),d.className="cpr-grid",d.append(j("span","cpr-heading","EXPECTED"),j("span","cpr-heading","ACTUAL")),T.kind==="output"){let w=T.lines,O=Re(g||k),H=Math.max(w.length,O.length,1);for(let y=0;y<H;y+=1){let q=w[y],P=O[y],G=w.length===0&&O.length===0||q!==void 0&&P!==void 0&&q===P,A=q===void 0?"\u2014":q||"(blank line)",V=P===void 0?"\u2014":P||"(blank line)";Ut(d,"cpr-value cpr-expected "+(G?"is-match":"is-mismatch"),A,y,G?"Expected, matched":"Expected, differs"),Ut(d,"cpr-value cpr-actual "+(G?"is-match":"is-mismatch"),V,y,G?"Actual, matched":"Actual, differs")}w.filter((y,q)=>y!==O[q]).length+Math.max(0,O.length-w.length)===0?d.classList.add("is-match"):d.classList.add("is-mismatch");return}if(T.kind==="contains"){let w=j("div","cpr-fragments");for(let B of T.lines){let y=String(g??"").includes(B);w.append(j("span","cpr-fragment "+(y?"is-match":"is-mismatch"),B))}let O=j("div","cpr-generic-block");O.append(j("span","cpr-generic-label","SHOULD INCLUDE"),w);let H=j("div","cpr-generic-block");H.append(j("span","cpr-generic-label",k?"ERROR":"ACTUAL OUTPUT"),j("pre","cpr-output",Je(k||g).join(`
`))),d.append(O,H),d.classList.add($?"is-match":"is-mismatch");return}if(T.kind==="regex"){let w=j("div","cpr-generic-block");w.append(j("span","cpr-generic-label","EXPECTED PATTERN"),j("code","cpr-pattern",T.text));let O=j("div","cpr-generic-block");O.append(j("span","cpr-generic-label",k?"ERROR":"ACTUAL OUTPUT"),j("pre","cpr-output",Je(k||g).join(`
`))),d.append(w,O),d.classList.add($?"is-match":"is-mismatch");return}let C=j("div","cpr-generic-block cpr-single");C.append(j("span","cpr-generic-label",k?"ERROR":"YOUR OUTPUT"),j("pre","cpr-output",Je(k||g).join(`
`))),d.append(C),d.classList.add(k?"is-mismatch":"is-review")}function b(f){if(u.replaceChildren(),f&&!f.empty){u.append(j("span","cpr-meta-chip",`${f.total} traced steps`)),u.append(j("span","cpr-meta-chip",`line ${f.activeLine} \xB7 ${f.eventLabel}`));let T=f.variables.filter(g=>g.changed&&!g.missing).slice(0,2);for(let g of T)u.append(j("span","cpr-meta-value",`${g.name} ${g.display}`))}else f&&u.append(j("span","cpr-meta-chip","No step trace for this run"))}function p(f={}){let T=mn(f.expect||{}),g=f.error||"",$=String(f.output??""),k=Dt(f.trace,f.source),C=hn(f.trace,f.source),w=f.trace?.error,H=!!(g||w)?"error":f.passed===!0?"pass":f.passed===!1?"fail":"review",B=f.milestone==="first-pass"||f.milestone==="recovered"?f.milestone:"";t.hidden=!1,t.className="cpr is-"+H+(B?" is-milestone":""),t.dataset.state=H,B?t.dataset.milestone=B:delete t.dataset.milestone,t.setAttribute("aria-label",`Checkpoint replay: ${H}. Expected versus actual output.`),c.textContent=H==="pass"?"MATCH":H==="fail"?"DIFF":H==="error"?"ERROR":"REVIEW",r.textContent=B==="first-pass"?"FIRST PASS":B==="recovered"?"BUG FIXED":"",r.hidden=!B,a.textContent=B==="first-pass"?"First pass":B==="recovered"?"Bug fixed":"Expected vs actual",h.textContent=bn({model:C,trace:f.trace,error:g||w,expected:T,actual:$,passed:f.passed}),m(k,T,$,f.passed,g||(w?[w.type,w.message].filter(Boolean).join(": "):"")),b(k),t.classList.remove("is-playing"),t.offsetWidth,t.classList.add("is-playing")}function x(){t.hidden=!0,t.className="cpr",delete t.dataset.state,delete t.dataset.milestone,d.replaceChildren(),h.textContent="",u.replaceChildren(),r.hidden=!0}function N(){e.replaceChildren()}return{element:t,show:p,reset:x,destroy:N}}var yn="http://www.w3.org/2000/svg",vn={welcome:"Start","reading-code":"Read","values-types":"Values","functions-scope":"Functions","arrays-loops":"Loops","objects-maps":"Objects","strings-regex":"Text","hash-maps":"Sets","two-pointers":"Pointers","sliding-window":"Window","binary-search":"Binary",recursion:"Recursion","dynamic-programming":"DP","trees-graphs":"Graphs",complexity:"Growth","debugging-tests":"Tests"},wn=[[32,36],[100,66],[168,34],[236,68],[304,36],[372,68],[440,34],[518,64],[518,113],[440,84],[372,116],[304,84],[236,116],[168,84],[100,116],[32,84]],xn=[[/binary[- ]?search|\bbinary\b/,"binary-search"],[/sliding[- ]?window|\bwindow\b/,"sliding-window"],[/two[- ]?pointer|pointer/,"two-pointers"],[/dynamic[- ]?program|memoization|\bdp\b/,"dynamic-programming"],[/recursion|recursive|call stack/,"recursion"],[/tree|graph|\bnode\b|\bedge\b|queue/,"trees-graphs"],[/complexity|big[- ]?o|performance/,"complexity"],[/hash|dictionary|\bset\b|\bmap\b|lookup/,"hash-maps"],[/string|text|regex|character|symbol/,"strings-regex"],[/array|list|loop|iteration|enumerable|collection|slice/,"arrays-loops"],[/function|method|block|closure|scope|lambda/,"functions-scope"],[/class|object|struct|interface|module/,"objects-maps"],[/test|debug|error|exception|assert/,"debugging-tests"],[/number|integer|float|boolean|\btype\b|variable|\bvalue\b/,"values-types"],[/print|puts|output|console/,"values-types"],[/http|request|response|route|controller|rails|sinatra|browser|\bview\b/,"reading-code"],[/read|syntax|statement|source|\bcode\b/,"reading-code"],[/welcome|setup|install|\btool/,"welcome"]];function Z(e,t,n){let o=document.createElement(e);return t&&(o.className=t),n!==void 0&&(o.textContent=n),o}function ae(e,t){let n=document.createElementNS(yn,e);return t&&n.setAttribute("class",t),n}function Ft(e,t){if(!e)return"";if(e.concept&&t[e.concept])return e.concept;if(t[e.id])return e.id;let n=[e.title,e.summary,...e.tags||[],...e.objectives||[]].filter(Boolean).join(" ").toLowerCase();for(let[o,s]of xn)if(o.test(n)&&t[s])return s;return""}function kn(e,t){return vn[e]||String(t[e]?.[0]||e).split(/\s+/)[0].slice(0,11)}function Gt(e,t={}){if(!e)return null;let n=t.concepts||{},o=Array.isArray(t.lessons)?t.lessons:[],s=new Map(o.map(A=>[A.id,A])),a=Object.keys(n);if(!a.length)return null;let i=t.currentLesson||null,r=Ft(i,n)||(n["reading-code"]?"reading-code":n.welcome?"welcome":a[0]),c=()=>{try{let A=t.getCompletedIds?.();return A instanceof Set?A:new Set(A||[])}catch{return new Set}};e.replaceChildren();let l=Z("section","learn-constellation");l.setAttribute("aria-label","Concept constellation");let d=Z("header","lc-head"),h=Z("div","lc-head-copy");h.append(Z("p","lc-kicker","CONCEPT CONSTELLATION"),Z("strong","lc-title","The map behind the lesson"));let u=Z("span","lc-count","0 / "+a.length+" mapped");d.append(h,u);let m=Z("div","lc-stage"),b=ae("svg","lc-map");b.setAttribute("viewBox","0 0 560 146"),b.setAttribute("role","img");let p=ae("g","lc-edges"),x=ae("g","lc-nodes");b.append(p,x),m.append(b);let N=Z("div","lc-current"),f=Z("span",void 0,"NOW EXPLORING"),T=Z("strong"),g=Z("small");N.append(f,T,g);let $=Z("p","lc-note","Finish a checkpoint to light the next idea.");l.append(d,m,N,$),e.append(l);let k=new Map,C=new Map,w=new Map(a.map((A,V)=>[A,wn[V]||[40+V%8*68,34+Math.floor(V/8)*70]])),O=[["values-types","functions-scope"],["arrays-loops","strings-regex"],["arrays-loops","two-pointers"],["hash-maps","objects-maps"],["two-pointers","sliding-window"],["sliding-window","binary-search"],["recursion","trees-graphs"],["recursion","dynamic-programming"],["complexity","debugging-tests"]];for(let A=0;A<a.length-1;A+=1){let V=a[A],F=a[A+1],[z,S]=w.get(V),[I,L]=w.get(F),U=ae("path","lc-edge");U.setAttribute("d",`M${z} ${S} L${I} ${L}`),p.append(U),C.set(V+"|"+F,U)}for(let[A,V]of O){if(!w.has(A)||!w.has(V))continue;let[F,z]=w.get(A),[S,I]=w.get(V),L=ae("path","lc-edge lc-edge--cross");L.setAttribute("d",`M${F} ${z} L${S} ${I}`),p.append(L),C.set(A+"|"+V,L)}for(let A of a){let[V,F]=w.get(A),z=ae("g","lc-node is-locked");z.dataset.concept=A;let S=ae("title");S.textContent=n[A]?.[0]||A;let I=ae("circle","lc-halo");I.setAttribute("cx",String(V)),I.setAttribute("cy",String(F)),I.setAttribute("r","10");let L=ae("circle","lc-star");L.setAttribute("cx",String(V)),L.setAttribute("cy",String(F)),L.setAttribute("r","3.2");let U=ae("text","lc-node-label");U.setAttribute("x",String(V)),U.setAttribute("y",String(F+15)),U.setAttribute("text-anchor","middle"),U.textContent=kn(A,n),z.append(S,I,L,U),x.append(z),k.set(A,z)}let H=new Set,B=new Set,y=!1,q=0;function P(){let A=c(),V=new Set;for(let L of A){let U=Ft(s.get(L),n);U&&V.add(U)}let F=new Set(V);r&&F.add(r);let z=y?new Set([...F].filter(L=>!B.has(L))):new Set;H=V,B=F;for(let L of a){let U=k.get(L),X=H.has(L),Q=L===r;U.classList.toggle("is-mastered",X),U.classList.toggle("is-current",Q),U.classList.toggle("is-locked",!B.has(L)),U.classList.toggle("is-new",z.has(L))}for(let[L,U]of C){let[X,Q]=L.split("|");U.classList.toggle("is-lit",B.has(X)&&B.has(Q))}let S=n[r]||null;T.textContent=S?.[0]||i?.title||"Choose a lesson",g.textContent=S?.[1]?String(S[1]).split(". ")[0].slice(0,120):i?.summary||"This idea will light up as you learn.",u.textContent=`${H.size} / ${a.length} mapped`;let I=`Concept constellation. ${H.size} of ${a.length} ideas mapped. Current idea: ${S?.[0]||i?.title||"none"}.`;l.setAttribute("aria-label",I),b.setAttribute("aria-label",I),z.size&&(clearTimeout(q),q=setTimeout(()=>{for(let L of z)k.get(L)?.classList.remove("is-new")},1e3)),y=!0}function G(){clearTimeout(q),e.replaceChildren()}return P(),{element:l,update:P,destroy:G}}var Xe={welcome:{ruby:`puts "Ready to learn"
puts "Lesson 1"`,python:`print("Ready to learn")
print("Lesson 1")`},"reading-code":{ruby:`a = 3
b = a + 2
a = b * 2
puts a + b`,python:`a = 3
b = a + 2
a = b * 2
print(a + b)`},"values-types":{ruby:`item = "tea"
price = 120
count = 3
puts "#{item} x #{count} = #{price * count}"`,python:`item = "tea"
price = 120
count = 3
print(f"{item} x {count} = {price * count}")`},"functions-scope":{ruby:`def describe(name, count)
  "#{count} tickets for #{name}"
end
puts describe("Ada", 2)`,python:`def describe(name, count):
    return f"{count} tickets for {name}"
print(describe("Ada", 2))`},"arrays-loops":{ruby:`prices = [3, 5, 7, 11]
total = 0
prices.each { |price| total += price }
puts total`,python:`prices = [3, 5, 7, 11]
total = 0
for price in prices:
    total += price
print(total)`},"problem-contract":{ruby:`readings = [4, -2, 7, 0, 5]
threshold = 3
count = 0
readings.each { |reading| count += 1 if reading >= threshold }
puts count`,python:`readings = [4, -2, 7, 0, 5]
threshold = 3
count = 0
for reading in readings:
    if reading >= threshold:
        count += 1
print(count)`},"objects-maps":{ruby:`words = ["go", "stop", "go", "go", "wait"]
counts = Hash.new(0)
words.each { |word| counts[word] += 1 }
puts "go=#{counts["go"]}"
puts "distinct=#{counts.size}"`,python:`words = ["go", "stop", "go", "go", "wait"]
counts = {}
for word in words:
    counts[word] = counts.get(word, 0) + 1
print("go=" + str(counts["go"]))
print("distinct=" + str(len(counts)))`},"strings-regex":{ruby:`ref = "AB-42-x9"
puts ref.scan(/\\d/).join`,python:`ref = "AB-42-x9"
print("".join(c for c in ref if c.isdigit()))`},"hash-maps":{ruby:`require "set"
ids = ["k3", "p1", "k3", "z9", "p1"]
seen = Set.new
repeat = "none"
ids.each do |id|
  if seen.include?(id)
    repeat = id
    break
  end
  seen.add(id)
end
puts repeat`,python:`ids = ["k3", "p1", "k3", "z9", "p1"]
seen = set()
repeat = "none"
for item in ids:
    if item in seen:
        repeat = item
        break
    seen.add(item)
print(repeat)`},"two-pointers":{ruby:`nums = [1, 4, 7, 12, 15]
target = 19
left = 0
right = nums.length - 1
while left < right
  sum = nums[left] + nums[right]
  if sum == target
    puts "#{nums[left]},#{nums[right]}"
    break
  elsif sum < target
    left += 1
  else
    right -= 1
  end
end`,python:`nums = [1, 4, 7, 12, 15]
target = 19
left, right = 0, len(nums) - 1
while left < right:
    total = nums[left] + nums[right]
    if total == target:
        print(f"{nums[left]},{nums[right]}")
        break
    if total < target:
        left += 1
    else:
        right -= 1`},"sliding-window":{ruby:`nums = [2, 1, 5, 1, 3, 2]
k = 3
sum = nums.first(k).sum
best = sum
(k...nums.length).each do |i|
  sum += nums[i] - nums[i-k]
  best = [best, sum].max
end
puts best`,python:`nums = [2, 1, 5, 1, 3, 2]
k = 3
total = sum(nums[:k])
best = total
for i in range(k, len(nums)):
    total += nums[i] - nums[i-k]
    best = max(best, total)
print(best)`},"binary-search":{ruby:`nums = [2, 4, 4, 6, 10]
target = 5
lo = 0
hi = nums.length - 1
while lo <= hi
  mid = lo + (hi-lo) / 2
  if nums[mid] < target
    lo = mid + 1
  else
    hi = mid - 1
  end
end
puts lo`,python:`nums = [2, 4, 4, 6, 10]
target = 5
lo, hi = 0, len(nums)-1
while lo <= hi:
    mid = lo + (hi-lo)//2
    if nums[mid] < target:
        lo = mid+1
    else:
        hi = mid-1
print(lo)`},recursion:{ruby:`def factorial(n)
  return 1 if n <= 1
  n * factorial(n - 1)
end
puts factorial(5)`,python:`def factorial(n):
    if n <= 1:
        return 1
    return n * factorial(n - 1)
print(factorial(5))`},"dynamic-programming":{ruby:`n = 6
ways = [1, 1, 2]
(3..n).each { |i| ways[i] = ways[i-1] + ways[i-2] + ways[i-3] }
puts ways[n]`,python:`n = 6
ways = [1, 1, 2]
for i in range(3, n+1):
    ways.append(ways[i-1] + ways[i-2] + ways[i-3])
print(ways[n])`},"trees-graphs":{ruby:`require "set"
graph = {"a"=>["b","c"], "b"=>["a"], "c"=>["a","d"], "d"=>["c"], "e"=>["f"], "f"=>["e"]}
seen = Set["a"]
queue = ["a"]
until queue.empty?
  graph[queue.shift].each do |item|
    next if seen.include?(item)
    seen.add(item)
    queue << item
  end
end
puts seen.size`,python:`graph = {"a":["b","c"], "b":["a"], "c":["a","d"], "d":["c"], "e":["f"], "f":["e"]}
seen = {"a"}
queue = ["a"]
while queue:
    for item in graph[queue.pop(0)]:
        if item not in seen:
            seen.add(item)
            queue.append(item)
print(len(seen))`},complexity:{ruby:`n = 6
steps = 0
n.times do |i|
  ((i+1)...n).each { steps += 1 }
end
puts "#{steps} O(n^2)"`,python:`n = 6
steps = 0
for i in range(n):
    for j in range(i+1,n):
        steps += 1
print(f"{steps} O(n^2)")`},"debugging-tests":{ruby:`nums = [1, 2, 4, 5, 6]
def count_even(list)
  count = 0
  list.each { |n| count += 1 if n % 2 == 0 }
  count
end
puts count_even(nums)`,python:`nums = [1, 2, 4, 5, 6]
def count_even(items):
    count = 0
    for n in items:
        if n % 2 == 0:
            count += 1
    return count
print(count_even(nums))`}};var Qe={welcome:{ruby:"Use puts to print a value followed by a newline. Ruby returns the last expression of a method automatically.",python:"Use print() to display values. Python uses indentation to group statements."},"reading-code":{ruby:"Assignments update local variables. Read each expression using the current values before moving to the next line.",python:"Assignments bind names to values. Follow the statements in order and track each new binding."},"values-types":{ruby:"Strings use quotes. Interpolate values into a double-quoted string with #{expression}.",python:'Strings use quotes. An f-string such as f"{count}" evaluates an expression inside braces.'},"functions-scope":{ruby:"Define a method with def and end. Its final expression becomes the return value unless you return earlier.",python:"Define a function with def and a colon. Indent its body and use return to send a value back."},"arrays-loops":{ruby:"Arrays preserve order. each visits their elements, while map creates an array of transformed values.",python:"Lists preserve order. Use for item in items to visit elements and a list comprehension to create a transformed list."},"objects-maps":{ruby:"A Hash maps keys to values. Hash.new(0) provides a zero default for counting without inserting missing keys.",python:"A dict maps keys to values. counts.get(key, 0) provides a default when a key is missing."},"strings-regex":{ruby:"String#scan collects matches. Use /\\d/ to find digits and join to combine the matches.",python:"Iterate over a string to inspect characters. str.isdigit() identifies digit characters, and join combines a sequence."},"hash-maps":{ruby:"Require the set library to use Set. add stores a value and include? checks membership.",python:"set() creates an empty set. add stores an element, and the in operator checks membership."},"two-pointers":{ruby:"Use array[index] to inspect both ends. A while loop can move the left and right indices independently.",python:"Use list[index] for each end. Python supports assigning both pointers in one statement."},"sliding-window":{ruby:"Array#sum adds the initial window. A range can visit each incoming index as the window moves.",python:"sum(nums[:k]) computes the first window. Each step adds the incoming item and subtracts the outgoing item."},"binary-search":{ruby:"Integer division with / returns an Integer when both operands are integers. Maintain the search boundaries carefully.",python:"Use // for integer division when computing a midpoint. A half-open interval avoids accessing an index beyond the list."},recursion:{ruby:"A base case stops recursive calls. Each return multiplies the current n by the smaller result.",python:"A base case stops recursive calls. Each stack frame retains its own n until the smaller call returns."},"dynamic-programming":{ruby:"Store previously computed answers in an array, then use earlier entries to compute the next answer.",python:"Store earlier results in a list. append adds each new result after the values it depends on."},"trees-graphs":{ruby:"A Hash of arrays represents adjacency. A Set tracks visited nodes so cycles do not repeat work.",python:"A dict of lists represents adjacency. A set tracks visited nodes so cycles do not repeat work."},complexity:{ruby:"A nested range beginning at i + 1 visits each unordered pair once. Count loop iterations to see the quadratic growth.",python:"Nested range loops can count pairs without repeating them. The number of iterations grows quadratically with input size."},"debugging-tests":{ruby:"Check the condition with an odd number, an even number, an empty array, and multiple even values.",python:"Test the condition with odd and even values, an empty list, and repeated even numbers. Compare actual output to expected output."}};var Cn={welcome:`puts("Ready to learn");
puts("Lesson 1");`,"reading-code":`int a = 3;
int b = a + 2;
a = b * 2;
printf("%d\\n", a + b);`,"values-types":`const char *item = "tea";
int price = 120, count = 3;
printf("%s x %d = %d\\n", item, count, price * count);`,"functions-scope":'describe("Ada", 2);',"arrays-loops":`int prices[] = {3, 5, 7, 11};
int total = 0;
for (size_t i = 0; i < sizeof prices / sizeof prices[0]; ++i) total += prices[i];
printf("%d\\n", total);`,"problem-contract":`int readings[] = {4, -2, 7, 0, 5};
int count = 0;
for (size_t i = 0; i < sizeof readings / sizeof readings[0]; ++i) if (readings[i] >= 3) ++count;
printf("%d\\n", count);`,"objects-maps":`const char *words[] = {"go", "stop", "go", "go", "wait"};
int distinct = 0, go = 0;
for (int i = 0; i < 5; ++i) {
    int j = 0;
    while (j < i && strcmp(words[i], words[j]) != 0) ++j;
    distinct += j == i;
    go += strcmp(words[i], "go") == 0;
}
printf("go=%d\\ndistinct=%d\\n", go, distinct);`,"strings-regex":`const char *text = "AB-42-x9";
for (; *text; ++text) if (*text >= '0' && *text <= '9') putchar(*text);
putchar('\\n');`,"hash-maps":`const char *ids[] = {"k3","p1","k3","z9","p1"};
for (int i = 0; i < 5; ++i) {
    for (int j = 0; j < i; ++j) {
        if (strcmp(ids[i], ids[j]) == 0) { puts(ids[i]); return 0; }
    }
}`,"two-pointers":`int a[] = {1,4,7,12,15};
int left = 0, right = 4;
while (left < right) {
    int sum = a[left] + a[right];
    if (sum == 19) { printf("%d,%d\\n", a[left], a[right]); break; }
    if (sum < 19) ++left; else --right;
}`,"sliding-window":`int a[] = {2,1,5,1,3,2};
int sum = a[0]+a[1]+a[2], best = sum;
for (int i = 3; i < 6; ++i) {
    sum += a[i] - a[i-3];
    if (sum > best) best = sum;
}
printf("%d\\n", best);`,"binary-search":`int a[] = {2,4,4,6,10};
int lo = 0, hi = 5;
while (lo < hi) {
    int mid = lo + (hi-lo)/2;
    if (a[mid] < 5) lo = mid + 1; else hi = mid;
}
printf("%d\\n", lo);`,recursion:'printf("%d\\n", factorial(5));',"dynamic-programming":`int ways[7] = {1,1,2};
for (int i = 3; i <= 6; ++i) ways[i] = ways[i-1]+ways[i-2]+ways[i-3];
printf("%d\\n", ways[6]);`,"trees-graphs":`int edges[][2] = {{0,1},{0,2},{2,3},{4,5}};
int seen[6] = {1}, queue[6] = {0}, tail = 1;
for (int head = 0; head < tail; ++head) {
    for (int i = 0; i < 4; ++i) {
        int a = edges[i][0], b = edges[i][1];
        int next = a == queue[head] ? b : b == queue[head] ? a : -1;
        if (next >= 0 && !seen[next]) { seen[next] = 1; queue[tail++] = next; }
    }
}
printf("%d\\n", tail);`,complexity:`int steps = 0;
for (int i = 0; i < 6; ++i)
    for (int j = i+1; j < 6; ++j) ++steps;
printf("%d O(n^2)\\n", steps);`,"debugging-tests":`int a[] = {1,2,4,5,6}, count = 0;
for (int i = 0; i < 5; ++i) count += a[i] % 2 == 0;
printf("%d\\n", count);`},En={"functions-scope":`static void describe(const char *name, int count) { printf("%d tickets for %s\\n", count, name); }
`,recursion:`static int factorial(int n) { return n <= 1 ? 1 : n * factorial(n-1); }
`},Ze=Object.fromEntries(Object.entries(Cn).map(([e,t])=>[e,`#include <stdio.h>
#include <string.h>

`+(En[e]||"")+`int main(void) {
    `+t.replaceAll(`
`,`
    `)+`
}
`]));var Sn={welcome:'cout << "Ready to learn\\nLesson 1\\n";',"reading-code":'int a=3, b=a+2; a=b*2; cout << a+b << "\\n";',"values-types":'string item="tea"; int price=120, count=3; cout << item << " x " << count << " = " << price*count << "\\n";',"functions-scope":'auto describe=[](string name,int count){ return to_string(count)+" tickets for "+name; }; cout << describe("Ada",2) << "\\n";',"arrays-loops":'vector<int> prices{3,5,7,11}; int total=0; for(int price:prices) total+=price; cout << total << "\\n";',"problem-contract":'vector<int> readings{4,-2,7,0,5}; int count=0; for(int reading:readings) if(reading>=3) ++count; cout << count << "\\n";',"objects-maps":'vector<string> words{"go","stop","go","go","wait"}; map<string,int> counts; for(const auto& word:words) ++counts[word]; cout << "go=" << counts["go"] << "\\ndistinct=" << counts.size() << "\\n";',"strings-regex":`string ref="AB-42-x9"; for(char c:ref) if(c>='0' && c<='9') cout << c; cout << "\\n";`,"hash-maps":'vector<string> ids{"k3","p1","k3","z9","p1"}; set<string> seen; string repeat="none"; for(const auto& id:ids){ if(seen.count(id)){repeat=id; break;} seen.insert(id); } cout << repeat << "\\n";',"two-pointers":'vector<int> nums{1,4,7,12,15}; int target=19, left=0, right=(int)nums.size()-1; while(left<right){ int sum=nums[left]+nums[right]; if(sum==target){cout << nums[left] << "," << nums[right] << "\\n"; break;} if(sum<target) ++left; else --right; }',"sliding-window":'vector<int> nums{2,1,5,1,3,2}; int k=3, sum=0; for(int i=0;i<k;++i) sum+=nums[i]; int best=sum; for(int i=k;i<(int)nums.size();++i){sum+=nums[i]-nums[i-k]; best=max(best,sum);} cout << best << "\\n";',"binary-search":'vector<int> nums{2,4,4,6,10}; int target=5, lo=0, hi=(int)nums.size()-1; while(lo<=hi){int mid=lo+(hi-lo)/2; if(nums[mid]<target) lo=mid+1; else hi=mid-1;} cout << lo << "\\n";',recursion:'function<int(int)> factorial=[&](int n){return n<=1 ? 1 : n*factorial(n-1);}; cout << factorial(5) << "\\n";',"dynamic-programming":'int n=6; vector<int> ways{1,1,2}; for(int i=3;i<=n;++i) ways.push_back(ways[i-1]+ways[i-2]+ways[i-3]); cout << ways[n] << "\\n";',"trees-graphs":'map<string,vector<string>> graph{{"a",{"b","c"}},{"b",{"a"}},{"c",{"a","d"}},{"d",{"c"}},{"e",{"f"}},{"f",{"e"}}}; set<string> seen{"a"}; queue<string> q; q.push("a"); while(!q.empty()){auto node=q.front(); q.pop(); for(const auto& next:graph[node]) if(seen.insert(next).second) q.push(next);} cout << seen.size() << "\\n";',complexity:'int n=6, steps=0; for(int i=0;i<n;++i) for(int j=i+1;j<n;++j) ++steps; cout << steps << " O(n^2)\\n";',"debugging-tests":'vector<int> nums{1,2,4,5,6}; int count=0; for(int n:nums) if(n%2==0) ++count; cout << count << "\\n";'},Ln=`#include <algorithm>
#include <functional>
#include <iostream>
#include <map>
#include <queue>
#include <set>
#include <string>
#include <vector>
using namespace std;

`,et=Object.fromEntries(Object.entries(Sn).map(([e,t])=>[e,Ln+`int main() {
  `+t+`
}
`]));var Nn={welcome:`fmt.Println("Ready to learn")
fmt.Println("Lesson 1")`,"reading-code":`a := 3
b := a + 2
a = b * 2
fmt.Println(a + b)`,"values-types":`item, price, count := "tea", 120, 3
fmt.Printf("%s x %d = %d\\n", item, count, price * count)`,"functions-scope":`describe := func(name string, count int) string {
  return fmt.Sprintf("%d tickets for %s", count, name)
}
fmt.Println(describe("Ada", 2))`,"arrays-loops":`total := 0
for _, price := range []int{3, 5, 7, 11} {
  total += price
}
fmt.Println(total)`,"problem-contract":`count := 0
for _, reading := range []int{4, -2, 7, 0, 5} {
  if reading >= 3 {
    count++
  }
}
fmt.Println(count)`,"objects-maps":`counts := map[string]int{}
for _, word := range []string{"go","stop","go","go","wait"} {
  counts[word]++
}
fmt.Printf("go=%d\\ndistinct=%d\\n", counts["go"], len(counts))`,"strings-regex":`for _, digit := range "AB-42-x9" {
  if digit >= '0' && digit <= '9' { fmt.Printf("%c", digit) }
}
fmt.Println()`,"hash-maps":`seen := map[string]bool{}
for _, id := range []string{"k3","p1","k3","z9","p1"} {
  if seen[id] { fmt.Println(id); break }
  seen[id] = true
}`,"two-pointers":`nums := []int{1,4,7,12,15}
left, right := 0, len(nums)-1
for left < right {
  sum := nums[left] + nums[right]
  if sum == 19 { fmt.Printf("%d,%d\\n", nums[left], nums[right]); break }
  if sum < 19 { left++ } else { right-- }
}`,"sliding-window":`nums := []int{2,1,5,1,3,2}
k, sum := 3, 0
for _, n := range nums[:k] { sum += n }
best := sum
for i := k; i < len(nums); i++ {
  sum += nums[i] - nums[i-k]
  if sum > best { best = sum }
}
fmt.Println(best)`,"binary-search":`nums := []int{2,4,4,6,10}
lo, hi := 0, len(nums)
for lo < hi {
  mid := lo + (hi-lo)/2
  if nums[mid] < 5 { lo = mid+1 } else { hi = mid }
}
fmt.Println(lo)`,recursion:`var factorial func(int) int
factorial = func(n int) int {
  if n <= 1 { return 1 }
  return n * factorial(n-1)
}
fmt.Println(factorial(5))`,"dynamic-programming":`ways := []int{1,1,2}
for i := 3; i <= 6; i++ {
  ways = append(ways, ways[i-1]+ways[i-2]+ways[i-3])
}
fmt.Println(ways[6])`,"trees-graphs":`graph := map[string][]string{"a":{"b","c"}, "b":{"a"}, "c":{"a","d"}, "d":{"c"}, "e":{"f"}, "f":{"e"}}
queue := []string{"a"}
seen := map[string]bool{"a":true}
for head := 0; head < len(queue); head++ {
  for _, next := range graph[queue[head]] {
    if !seen[next] { seen[next] = true; queue = append(queue, next) }
  }
}
fmt.Println(len(seen))`,complexity:`steps := 0
for i := 0; i < 6; i++ {
  for j := i+1; j < 6; j++ { steps++ }
}
fmt.Printf("%d O(n^2)\\n", steps)`,"debugging-tests":`count := 0
for _, n := range []int{1,2,4,5,6} {
  if n%2 == 0 { count++ }
}
fmt.Println(count)`},tt=Object.fromEntries(Object.entries(Nn).map(([e,t])=>[e,`package main

import "fmt"

func main() {
  `+t.replaceAll(`
`,`
  `)+`
}
`]));var An={welcome:`System.out.println("Ready to learn");
System.out.println("Lesson 1");`,"reading-code":`int a = 3;
int b = a + 2;
a = b * 2;
System.out.println(a + b);`,"values-types":`String item = "tea";
int price = 120, count = 3;
System.out.printf("%s x %d = %d%n", item, count, price * count);`,"functions-scope":'System.out.println(describe("Ada", 2));',"arrays-loops":`int total = 0;
for (int price : new int[]{3,5,7,11}) total += price;
System.out.println(total);`,"problem-contract":`int count = 0;
for (int reading : new int[]{4,-2,7,0,5}) if (reading >= 3) count++;
System.out.println(count);`,"objects-maps":`var counts = new HashMap<String,Integer>();
for (String word : List.of("go","stop","go","go","wait")) counts.merge(word, 1, Integer::sum);
System.out.printf("go=%d%ndistinct=%d%n", counts.get("go"), counts.size());`,"strings-regex":`String ref = "AB-42-x9";
System.out.println(ref.replaceAll("[^0-9]", ""));`,"hash-maps":`var seen = new HashSet<String>();
for (String id : List.of("k3","p1","k3","z9","p1")) {
    if (!seen.add(id)) { System.out.println(id); break; }
}`,"two-pointers":`int[] nums = {1,4,7,12,15};
int left = 0, right = nums.length - 1;
while (left < right) {
    int sum = nums[left] + nums[right];
    if (sum == 19) { System.out.printf("%d,%d%n", nums[left], nums[right]); break; }
    if (sum < 19) left++; else right--;
}`,"sliding-window":`int[] nums = {2,1,5,1,3,2};
int k = 3, sum = 0;
for (int i = 0; i < k; i++) sum += nums[i];
int best = sum;
for (int i = k; i < nums.length; i++) {
    sum += nums[i] - nums[i-k];
    best = Math.max(best, sum);
}
System.out.println(best);`,"binary-search":`int[] nums = {2,4,4,6,10};
int lo = 0, hi = nums.length;
while (lo < hi) {
    int mid = lo + (hi-lo)/2;
    if (nums[mid] < 5) lo = mid+1; else hi = mid;
}
System.out.println(lo);`,recursion:"System.out.println(factorial(5));","dynamic-programming":`int[] ways = {1,1,2,0,0,0,0};
for (int i = 3; i < ways.length; i++) ways[i] = ways[i-1]+ways[i-2]+ways[i-3];
System.out.println(ways[6]);`,"trees-graphs":`var graph = Map.of("a", List.of("b","c"), "b", List.of("a"), "c", List.of("a","d"), "d", List.of("c"), "e", List.of("f"), "f", List.of("e"));
var seen = new HashSet<String>();
var queue = new ArrayDeque<String>();
seen.add("a"); queue.add("a");
while (!queue.isEmpty()) {
    for (var next : graph.get(queue.remove())) {
        if (seen.add(next)) queue.add(next);
    }
}
System.out.println(seen.size());`,complexity:`int steps = 0;
for (int i = 0; i < 6; i++) {
    for (int j = i+1; j < 6; j++) steps++;
}
System.out.println(steps + " O(n^2)");`,"debugging-tests":`int count = 0;
for (int n : new int[]{1,2,4,5,6}) {
    if (n % 2 == 0) count++;
}
System.out.println(count);`},Tn={"functions-scope":`    static String describe(String name, int count) {
        return count + " tickets for " + name;
    }
`,recursion:`    static int factorial(int n) {
        return n <= 1 ? 1 : n * factorial(n - 1);
    }
`},nt=Object.fromEntries(Object.entries(An).map(([e,t])=>[e,`import java.util.*;

class Main {
`+(Tn[e]||"")+`    public static void main(String[] args) {
        `+t.replaceAll(`
`,`
        `)+`
    }
}
`]));var $n={welcome:'println!("Ready to learn\\nLesson 1");',"reading-code":'let mut a=3; let b=a+2; a=b*2; println!("{}",a+b);',"values-types":'let item="tea"; let price=120; let count=3; println!("{} x {} = {}",item,count,price*count);',"functions-scope":'fn describe(name: &str,count: i32)->String { format!("{} tickets for {}",count,name) } println!("{}",describe("Ada",2));',"arrays-loops":'let prices=[3,5,7,11]; let mut total=0; for price in prices {total+=price;} println!("{}",total);',"problem-contract":'let readings=[4,-2,7,0,5]; let mut count=0; for reading in readings {if reading>=3 {count+=1;}} println!("{}",count);',"objects-maps":'use std::collections::HashMap; let words=["go","stop","go","go","wait"]; let mut counts=HashMap::new(); for word in words {*counts.entry(word).or_insert(0)+=1;} println!("go={}\\ndistinct={}",counts["go"],counts.len());',"strings-regex":'let reference="AB-42-x9"; let digits:String=reference.chars().filter(|c| c.is_ascii_digit()).collect(); println!("{}",digits);',"hash-maps":'use std::collections::HashSet; let ids=["k3","p1","k3","z9","p1"]; let mut seen=HashSet::new(); let mut repeat="none"; for id in ids {if !seen.insert(id){repeat=id;break;}} println!("{}",repeat);',"two-pointers":'let nums=[1,4,7,12,15]; let target=19; let (mut left,mut right)=(0,nums.len()-1); while left<right {let sum=nums[left]+nums[right]; if sum==target {println!("{},{}",nums[left],nums[right]);break;} if sum<target {left+=1;} else {right-=1;}}',"sliding-window":'let nums=[2,1,5,1,3,2]; let k=3; let mut sum:i32=nums[..k].iter().sum(); let mut best=sum; for i in k..nums.len(){sum+=nums[i]-nums[i-k];best=best.max(sum);} println!("{}",best);',"binary-search":'let nums=[2,4,4,6,10]; let target=5; let (mut lo,mut hi)=(0i32,nums.len() as i32-1); while lo<=hi {let mid=lo+(hi-lo)/2; if nums[mid as usize]<target {lo=mid+1;} else {hi=mid-1;}} println!("{}",lo);',recursion:'fn factorial(n:u32)->u32 {if n<=1 {1} else {n*factorial(n-1)}} println!("{}",factorial(5));',"dynamic-programming":'let n=6; let mut ways=vec![1,1,2]; for i in 3..=n {ways.push(ways[i-1]+ways[i-2]+ways[i-3]);} println!("{}",ways[n]);',"trees-graphs":'use std::collections::{HashMap,HashSet,VecDeque}; let graph=HashMap::from([("a",vec!["b","c"]),("b",vec!["a"]),("c",vec!["a","d"]),("d",vec!["c"]),("e",vec!["f"]),("f",vec!["e"])]); let mut seen=HashSet::from(["a"]); let mut queue=VecDeque::from(["a"]); while let Some(node)=queue.pop_front() {for next in &graph[node] {if seen.insert(*next){queue.push_back(*next);}}} println!("{}",seen.len());',complexity:'let n=6; let mut steps=0; for i in 0..n {for _j in (i+1)..n {steps+=1;}} println!("{} O(n^2)",steps);',"debugging-tests":'let nums=[1,2,4,5,6]; let mut count=0; for n in nums {if n%2==0 {count+=1;}} println!("{}",count);'},ot=Object.fromEntries(Object.entries($n).map(([e,t])=>[e,`fn main() {
  `+t+`
}
`]));var jn={welcome:'Console.WriteLine("Ready to learn\\nLesson 1");',"reading-code":"int a=3, b=a+2; a=b*2; Console.WriteLine(a+b);","values-types":'string item="tea"; int price=120, count=3; Console.WriteLine($"{item} x {count} = {price*count}");',"functions-scope":'string Describe(string name,int count) => $"{count} tickets for {name}"; Console.WriteLine(Describe("Ada",2));',"arrays-loops":"int[] prices={3,5,7,11}; int total=0; foreach(int price in prices) total+=price; Console.WriteLine(total);","problem-contract":"int[] readings={4,-2,7,0,5}; int count=0; foreach(int reading in readings) if(reading>=3) count++; Console.WriteLine(count);","objects-maps":'string[] words={"go","stop","go","go","wait"}; var counts=new Dictionary<string,int>(); foreach(var word in words) counts[word]=counts.GetValueOrDefault(word)+1; Console.WriteLine($"go={counts["go"]}\\ndistinct={counts.Count}");',"strings-regex":`string reference="AB-42-x9"; foreach(char c in reference) if(c>='0' && c<='9') Console.Write(c); Console.WriteLine();`,"hash-maps":'string[] ids={"k3","p1","k3","z9","p1"}; var seen=new HashSet<string>(); string repeat="none"; foreach(var id in ids) {if(!seen.Add(id)){repeat=id; break;}} Console.WriteLine(repeat);',"two-pointers":'int[] nums={1,4,7,12,15}; int target=19,left=0,right=nums.Length-1; while(left<right){int sum=nums[left]+nums[right]; if(sum==target){Console.WriteLine($"{nums[left]},{nums[right]}");break;} if(sum<target) left++; else right--;}',"sliding-window":"int[] nums={2,1,5,1,3,2}; int k=3,sum=0; for(int i=0;i<k;i++) sum+=nums[i]; int best=sum; for(int i=k;i<nums.Length;i++){sum+=nums[i]-nums[i-k];best=Math.Max(best,sum);} Console.WriteLine(best);","binary-search":"int[] nums={2,4,4,6,10}; int target=5,lo=0,hi=nums.Length-1; while(lo<=hi){int mid=lo+(hi-lo)/2; if(nums[mid]<target) lo=mid+1; else hi=mid-1;} Console.WriteLine(lo);",recursion:"int Factorial(int n) => n<=1 ? 1 : n*Factorial(n-1); Console.WriteLine(Factorial(5));","dynamic-programming":"int n=6; var ways=new List<int>{1,1,2}; for(int i=3;i<=n;i++) ways.Add(ways[i-1]+ways[i-2]+ways[i-3]); Console.WriteLine(ways[n]);","trees-graphs":'var graph=new Dictionary<string,string[]>{{"a",new[]{"b","c"}},{"b",new[]{"a"}},{"c",new[]{"a","d"}},{"d",new[]{"c"}},{"e",new[]{"f"}},{"f",new[]{"e"}}}; var seen=new HashSet<string>{"a"}; var queue=new Queue<string>(); queue.Enqueue("a"); while(queue.Count>0){var node=queue.Dequeue(); foreach(var next in graph[node]) if(seen.Add(next)) queue.Enqueue(next);} Console.WriteLine(seen.Count);',complexity:'int n=6,steps=0; for(int i=0;i<n;i++) for(int j=i+1;j<n;j++) steps++; Console.WriteLine($"{steps} O(n^2)");',"debugging-tests":"int[] nums={1,2,4,5,6}; int count=0; foreach(int n in nums) if(n%2==0) count++; Console.WriteLine(count);"},st=Object.fromEntries(Object.entries(jn).map(([e,t])=>[e,`using System;
using System.Collections.Generic;

class Program {
  static void Main() {
    `+t+`
  }
}
`]));var Kt=new URLSearchParams(location.search).get("path");if(Kt){let e=document.createElement("a");e.href="./learning-paths.html?"+new URLSearchParams({path:Kt,language:new URLSearchParams(location.search).get("language")||"javascript"}),e.textContent="\u2190 Back to problem path",e.className="offline-link",document.querySelector(".top-right")?.prepend(e)}var nn="codefield.learn.v1",_=e=>document.querySelector(e),Jt=new URLSearchParams(location.search).get("course"),ve="",ge={tracks:[...Ve.tracks,...Ee.tracks],lessons:[...Ve.lessons,...Ee.lessons]},me=ge.lessons,oe=new Map(me.map(e=>[e.id,e])),we=new Map(ge.tracks.map(e=>[e.id,e])),ut=Array.isArray(Ee.cards)?Ee.cards:[],Y=ge.tracks.flatMap(e=>e.lessonIds.map(t=>oe.get(t)).filter(Boolean)),v={completed:{},drafts:{},retrievals:{},labs:{},awards:{},xp:0,combo:0,bestCombo:0,lastId:""};try{let e=JSON.parse(localStorage.getItem(nn)||"{}");v={...v,...e,completed:e.completed||{},drafts:e.drafts||{},retrievals:e.retrievals||{},labs:e.labs||{},awards:e.awards||{},xp:Number(e.xp)||0,combo:Number(e.combo)||0,bestCombo:Number(e.bestCombo)||0}}catch{}var on="",D=null,W=null,pe=null,Pe=null,it=[],Se=null,at=null,rt=null,qe=new URLSearchParams(location.search).get("language")||(["python","rust","go"].includes(Jt)?Jt:""),E=Object.hasOwn(te,qe)?qe:"javascript",ne=e=>E==="javascript"?e:e+":"+E+(ve?":course":""),dt="",he=null,re=null,ce=()=>{try{localStorage.setItem(nn,JSON.stringify(v))}catch{}};function Yt(e,t=!1){v.completed[ne(e)]||(v.completed[ne(e)]=new Date().toISOString(),pt(50,`checkpoint:${ne(e)}`,"Checkpoint cleared"),ce(),xe(),fe(),Pe?.update(),Se?.next?.refresh(),Se?.map?.refresh(),t||ee("Checkpoint passed. Lesson marked complete."))}function ee(e){let t=document.querySelector(".coach-toast");t||(t=document.createElement("div"),t.className="coach-toast",t.setAttribute("role","status"),document.body.append(t)),t.textContent=e,t.classList.add("visible"),clearTimeout(ee.timer),ee.timer=setTimeout(()=>t.classList.remove("visible"),3200)}function Rn(e){let t=document.createElement("div");t.className="spark-flash",t.textContent=e,document.body.append(t),setTimeout(()=>t.remove(),1900)}var Xt=[{at:0,name:"Curious"},{at:150,name:"Apprentice"},{at:400,name:"Operator"},{at:800,name:"Builder"},{at:1400,name:"Shipper"},{at:2200,name:"Dangerous"}];function ct(e){let t=Math.max(0,Number(e)||0);return Xt.reduce((n,o)=>t>=o.at?o:n,Xt[0])}function pt(e,t,n="Spark earned"){if(!t||!e||(v.awards||={},v.awards[t]))return 0;let o=ct(v.xp);v.awards[t]=new Date().toISOString(),v.xp=Math.max(0,Number(v.xp)||0)+e,ce(),fe();let s=ct(v.xp);return Rn(s.name!==o.name?`RANK UP \xB7 ${s.name}`:`+${e} \u2726`),ee(`${n}. +${e} sparks.`),e}function fe(){let e=Y.filter(x=>v.completed[ne(x.id)]).length,t=Math.round(e/me.length*100),n=_("#learn-progress"),o=_("#learn-meter");n&&(n.style.width=`${t}%`),o&&o.setAttribute("aria-valuenow",String(t));let s=_("#learn-progress-modal"),a=_("#learn-meter-modal");s&&(s.style.width=`${t}%`),a&&a.setAttribute("aria-valuenow",String(t));let i=_("#learn-progress-label");i&&(i.textContent=`${e} of ${me.length} lessons complete`);let r=_("#pane-progress-label");r&&(r.textContent=`${e} / ${me.length} lessons`);let c=_("#track-summary");c&&(c.textContent=`${me.length} lessons across ${ge.tracks.length} tracks`),mt();let l=Math.max(0,Number(v.xp)||0),d=Math.max(0,Number(v.combo)||0),h=Object.values(v.labs||{}).filter(x=>x?.passed).length,u=_("#learn-xp"),m=_("#learn-combo"),b=_("#learn-loot"),p=_("#learn-rank");u&&(u.textContent=String(l)),m&&(m.textContent=`x${d}`),b&&(b.textContent=String(h)),p&&(p.textContent=ct(l).name)}function mt(){let e=_("#path-open-label");if(!e)return;let t=D?we.get(D.track):null;e.textContent=t&&D?`${t.title} \xB7 ${Y.indexOf(D)+1} of ${Y.length}`:"Choose a lesson"}function xe(){let e=_("#track-list");if(e){e.replaceChildren();for(let t of ge.tracks){let n=document.createElement("div");n.className="track-group";let o=document.createElement("h3"),s=t.lessonIds.filter(a=>v.completed[ne(a)]).length;o.innerHTML=`<span>${t.title}</span><em>${s}/${t.lessonIds.length}</em>`,n.append(o);for(let a of t.lessonIds){let i=oe.get(a);if(!i)continue;let r=document.createElement("button");r.type="button",r.className="lesson-link",r.setAttribute("aria-current",String(a===on)),r.title=i.title;let c=document.createElement("span");c.className="lesson-dot"+(v.completed[ne(a)]?" done":"");let l=document.createElement("span");l.textContent=i.title;let d=document.createElement("small");d.textContent=`${i.minutes}m`,r.append(c,l,d),r.onclick=()=>{ft(),Ie(a)},n.append(r)}e.append(n)}mt()}}function On(e,t,n){let o=document.createElement("section");o.className="lesson-section retrieval";let s=document.createElement("div");s.className="retrieval-head";let a=document.createElement("p");a.className="eyebrow",a.textContent="RETRIEVAL \xB7 CLOSE THE NOTES";let i=document.createElement("h4");i.textContent=e.title||"Explain it before you see it";let r=document.createElement("p");if(r.className="retrieval-prompt",r.textContent=e.prompt,s.append(a,i,r),e.hint){let $=document.createElement("details");$.className="retrieval-hint",$.append(Object.assign(document.createElement("summary"),{textContent:"Need a nudge?"}),Object.assign(document.createElement("p"),{textContent:e.hint})),s.append($)}let c=document.createElement("label");c.className="retrieval-field",c.append(Object.assign(document.createElement("span"),{textContent:"Your answer, from memory"}));let l=document.createElement("textarea");l.rows=4,l.placeholder="Say it in your own words. A rough answer is more useful than rereading.",c.append(l),s.append(c),o.append(s);let d=document.createElement("div");d.className="retrieval-actions";let h=document.createElement("button");h.type="button",h.className="pill-button",h.textContent="Reveal the model answer";let u=document.createElement("span");u.className="retrieval-privacy",u.textContent="Saved on this device only",d.append(h,u),o.append(d);let m=document.createElement("div");m.className="retrieval-model",m.hidden=!0,m.append(Object.assign(document.createElement("strong"),{textContent:"MODEL ANSWER"}),Object.assign(document.createElement("div"),{innerHTML:be(e.answer||"")}));let b=document.createElement("div");b.className="retrieval-check",b.hidden=!0,b.append(Object.assign(document.createElement("p"),{textContent:"How close were you? Be honest \u2014 this is the signal that decides what to review."}));let p=document.createElement("div");p.className="retrieval-ratings";let x=document.createElement("p");x.className="retrieval-result",x.setAttribute("role","status"),m.append(b,x),o.append(m);let N=t?.id?`${t.id}:${n}`:"";N&&(l.value=typeof v.retrievals?.[N]=="string"?v.retrievals[N]:"");let f=0;l.addEventListener("input",()=>{N&&(v.retrievals[N]=l.value,clearTimeout(f),f=setTimeout(ce,250))});let T=[["missed","Missed it","Good catch. Revisit this idea tomorrow and try again before rereading."],["almost","Almost","Close. Say the missing piece out loud, then write a one-line correction."],["solid","Got it","Solid. Come back tomorrow and answer it again without looking."]],g=T.map(([$,k,C])=>{let w=document.createElement("button");return w.type="button",w.className="retrieval-rating",w.textContent=k,w.onclick=()=>{for(let O of g)O.disabled=!0,O.classList.toggle("selected",O===w);N&&(v.retrievals[N+":grade"]=$),ce(),x.textContent=C},p.append(w),w});return b.append(p),h.onclick=()=>{if(m.hidden=!1,b.hidden=!1,h.disabled=!0,h.textContent="Answer revealed",N&&v.retrievals?.[N+":grade"]){let $=T.find(([k])=>k===v.retrievals[N+":grade"]);$&&(x.textContent=`Last self-check: ${$[1]}.`)}},o}function Pn(e,t,n){let o=document.createElement("section");o.className="lesson-section book-lab";let s=t?.id?`${t.id}:${n}`:"",a=s?v.labs?.[s]:null,i=document.createElement("div");i.className="book-lab-head";let r=document.createElement("div");r.append(Object.assign(document.createElement("p"),{className:"book-lab-kicker",textContent:"BOOK LAB \xB7 EDITOR CHALLENGE"})),r.append(Object.assign(document.createElement("h4"),{textContent:e.title})),r.append(Object.assign(document.createElement("div"),{className:"book-lab-task",innerHTML:be(e.task)}));let c=Object.assign(document.createElement("span"),{className:"book-lab-badge",textContent:a?.passed?"CLEARED":"RUNNABLE"});i.append(r,c);let l=document.createElement("div");l.className="book-lab-editor";let d=document.createElement("div");d.className="book-lab-actions";let h=Object.assign(document.createElement("button"),{type:"button",className:"pill-button",textContent:"Run"}),u=Object.assign(document.createElement("button"),{type:"button",className:"pill-button check",textContent:"Check it"}),m=Object.assign(document.createElement("button"),{type:"button",className:"text-button",textContent:"Reset"});d.append(h,u,m);let b=document.createElement("details");b.className="book-lab-hint",b.append(Object.assign(document.createElement("summary"),{textContent:"Need a nudge?"}),Object.assign(document.createElement("p"),{textContent:(e.hints||[]).join(" \xB7 ")||"Name the input, the transformation, and the output before writing code."}));let p=document.createElement("pre");p.className="book-lab-output",p.textContent=a?.passed?"Cleared. Edit the code and run it again if you want a different solution.":"Run the starter, then make it match the task.";let x=document.createElement("div");x.className="book-lab-loot",x.hidden=!a?.passed,x.innerHTML="<strong>Loot unlocked</strong>"+be(e.loot),o.append(i,l,d,b,p,x),a?.passed&&o.classList.add("is-cleared");let N=0,f=de(l,{language:e.language||"ruby",surface:"learn",value:a?.code??e.starter,label:`${t?.title||"Book"} lab`,tokenize:ke[e.language||"ruby"],autoIndent:!0,onChange:g=>{s&&(v.labs[s]={...v.labs[s]||{},code:g},clearTimeout(N),N=setTimeout(ce,250))}});it.push(f);let T=()=>{s&&(v.labs[s]={...v.labs[s]||{},code:f.getValue(),passed:!0,passedAt:new Date().toISOString()},o.classList.add("is-cleared"),c.textContent="CLEARED",x.hidden=!1,p.className="book-lab-output is-pass",p.textContent="Cleared. Loot unlocked below.",pt(25,`lab:${s}`,"Book Lab cleared"))};return h.onclick=async()=>{h.disabled=!0,p.className="book-lab-output",p.textContent="Running\u2026";let g=await ie(e.language||"ruby",f.getValue());p.textContent=g.ok?g.output||"(no output)":`${g.error||"The lab failed."}${g.output?`
${g.output}`:""}`,p.classList.add(g.ok?"is-pass":"is-fail"),h.disabled=!1},u.onclick=async()=>{u.disabled=!0,p.className="book-lab-output",p.textContent="Checking\u2026";let g=await ie(e.language||"ruby",f.getValue());g.ok?(g.output||"").trim()===e.expected.trim()?T():(p.textContent=`Expected:
${e.expected}

Got:
${g.output||"(no output)"}`,p.classList.add("is-fail"),ee("Close. Compare the expected and actual output line by line.")):(p.textContent=`${g.error||"The lab failed."}${g.output?`
${g.output}`:""}`,p.classList.add("is-fail"),ee("Not yet. Read the first failing line, then try one smaller change.")),u.disabled=!1},m.onclick=()=>{f.setValue(e.starter),s&&(v.labs[s]={...v.labs[s]||{},code:e.starter}),p.className="book-lab-output",p.textContent="Starter restored. Make one change and run it.",ce()},o}function Qt(e,t=null,n=-1){if(e.type==="lab")return Pn(e,t,n);if(e.type==="retrieval")return On(e,t,n);if(e.type==="prose"){let o=document.createElement("section");return o.className="lesson-section lesson-prose",o.innerHTML=be(e.html),o}if(e.type==="callout"){let o=document.createElement("aside");if(o.className=`lesson-section lesson-callout lesson-callout--${e.tone||"tip"}`,e.title){let a=document.createElement("strong");a.textContent=e.title,o.append(a)}let s=document.createElement("div");return s.innerHTML=be(e.html),o.append(s),o}if(e.type==="code"){let o=document.createElement("figure");o.className="lesson-section snippet";let s=document.createElement("div");s.className="snippet-bar";let a=document.createElement("strong");a.textContent=e.label||te[e.language||ve||"javascript"]||"Code";let i=document.createElement("button");i.type="button",i.className="pill-button",i.textContent="Run";let r=document.createElement("button");r.type="button",r.className="text-button",r.textContent="Copy",r.onclick=async()=>{try{await navigator.clipboard.writeText(e.code),r.textContent="Copied",setTimeout(()=>{r.textContent="Copy"},1400)}catch{}};let c=document.createElement("button");c.type="button",c.className="text-button",c.textContent="Ask coach",c.onclick=()=>{he=e.code,Me.open(),Me.ask("Explain this example in plain language, then ask me one question about it.")};let l=document.createElement("button");l.type="button",l.className="text-button",l.textContent="Open in editor",l.onclick=()=>{re?.open(e.code,`${D?.title||"Lesson"} \xB7 ${e.caption||"example"}`,e.language||ve||"javascript")};let d=document.createElement("span");d.className="lesson-language-note",d.textContent="Read only",e.runnable===!1?s.append(a,c,r,d):s.append(a,l,c,r,i);let h=document.createElement("pre"),u=document.createElement("code");u.textContent=e.code,h.append(u);let m=document.createElement("figcaption");m.className="snippet-caption",m.textContent=e.caption||"",e.caption||(m.hidden=!0);let b=document.createElement("div");return b.className="snippet-output",b.setAttribute("role","status"),o.append(s,h,m,b),i.onclick=async()=>{i.disabled=!0,b.textContent="Running\u2026",b.classList.remove("error");let p=await ie(e.language||ve||"javascript",e.code);b.textContent=p.ok?[p.output,p.value&&p.value!=="undefined"?`\u21D2 ${p.value}`:""].filter(Boolean).join(`
`)||"(no output)":`${p.error||"The snippet failed."}${p.output?`
${p.output}`:""}`,b.classList.toggle("error",!p.ok),i.disabled=!1},o}if(e.type==="quiz"){let o=document.createElement("section");o.className="lesson-section quiz";let s=document.createElement("h4");s.textContent=e.question;let a=document.createElement("div");a.className="quiz-options";let i=document.createElement("p");i.className="quiz-explain",i.hidden=!0,i.textContent=e.explain||"";let r=(e.options||[]).map((c,l)=>{let d=document.createElement("button");d.type="button",d.className="quiz-option";let h=document.createElement("b");h.textContent=String.fromCharCode(65+l);let u=document.createElement("span");return u.textContent=c,d.append(h,u),d.onclick=()=>{for(let[m,b]of r.entries())b.disabled=!0,m===e.answer?b.classList.add("correct"):m===l&&b.classList.add("wrong");if(i.hidden=!1,i.textContent=`${l===e.answer?"Correct. ":`Not quite \u2014 the answer is ${String.fromCharCode(65+e.answer)}. `}${e.explain||""}`,t&&n>=0){let m=null;try{m=window.localStorage}catch{}let b=xt(t.id,n),p=Ct(m,b,l,l===e.answer);l===e.answer?(v.combo=Math.max(0,Number(v.combo)||0)+1,v.bestCombo=Math.max(Number(v.bestCombo)||0,v.combo),pt(5+Math.min(v.combo,5)*2,`quiz:${b}`,`Combo x${v.combo}`)):(v.combo=0,ce(),fe()),p?.saved&&!o.querySelector(".quiz-recall-note")&&o.append(Object.assign(document.createElement("p"),{className:"quiz-recall-note",textContent:"Saved to your recall deck."})),p?.saved&&window.dispatchEvent(new Event(We))}},d});return a.append(...r),o.append(s,a,i),o}return null}function qn(e,t){let n=String(t||"");if(e.kind==="output")return n.trim()===String(e.value).trim();if(e.kind==="contains")return(e.values||[]).every(o=>n.includes(o));if(e.kind==="regex")try{return new RegExp(e.pattern,e.flags||"").test(n)}catch{return!1}return null}function lt(e){return e.kind==="output"?`Expected output:
${e.value}`:e.kind==="contains"?`Output should include: ${(e.values||[]).join(" \xB7 ")}`:e.kind==="regex"?`Output should match /${e.pattern}/${e.flags||""}`:"This checkpoint is reviewed by you, or by the coach."}function In(e){if(!e.problem)return null;let t=document.createElement("section");t.className="lesson-section lesson-callout lesson-callout--tip";let n=document.createElement("p");n.className="eyebrow",n.textContent="APPLY IT";let o=document.createElement("h3");o.textContent="Take the idea for a run";let s=document.createElement("p");s.textContent="Open the matching challenge in the problem workspace. The judge runs the same language as this lesson.";let a=document.createElement("a");return a.className="pill-button",a.textContent="Open the challenge \u2192",a.href="problems-v2.html?"+new URLSearchParams({p:e.problem,mode:"problem",language:e.language||E}),t.append(n,o,s,a),t}function ht(){try{return window.localStorage}catch{return null}}function sn(){try{return JSON.parse(localStorage.getItem("codefield.practice.v1")||"{}").attempts||{}}catch{return{}}}function Mn(){let e=sn(),t=ut;return ge.tracks.flatMap(n=>{let o=n.lessonIds.map(a=>oe.get(a)?.problem).filter(Boolean);return(Array.isArray(n.stages)&&n.stages.length?n.stages:[{title:n.title,lessonIds:n.lessonIds,problemSlugs:o}]).map((a,i)=>{let r=a.lessonIds||[],c=r[0];return{id:`${n.id}::${i}`,title:a.title||n.title,lessonIds:r,problemSlugs:Array.isArray(a.problemSlugs)&&a.problemSlugs.length?a.problemSlugs:r.map(l=>oe.get(l)?.problem).filter(Boolean),href:c?`./learn.html?${new URLSearchParams({lesson:c,language:n.language||E})}`:"",attempts:e,cards:t}})})}function Bn(e){let t=De(ht()),n=[...ut,...kt(t)],o=$e(v),s=Y.find(a=>a.problem&&!o.has(a.id));return{state:t,cards:n,lessons:Y,completedIds:o,currentLessonId:e.id,path:s?{title:"Learn",nextProblem:{slug:s.problem,title:s.problem.replaceAll("-"," "),stage:s.title,difficulty:s.level}}:null,attempts:sn(),language:E,hrefs:{recall:"./learn.html?recall=1",learn:"./learn.html",practice:"./problems-v2.html",bug:"./bug-hunt.html"}}}function Be(){let e=D,t=_("#lesson-main"),n=_("#workbench-body");W&&W.destroy(),W=null,pe?.destroy(),pe=null,Pe?.destroy(),Pe=null;for(let y of it)y.destroy();if(it=[],Se?.destroy(),Se=null,at=null,rt?.destroy(),rt=null,t.replaceChildren(),n&&n.replaceChildren(),!e)return;document.title=`${e.title} \u2014 Codefield`;let o=document.createElement("div");o.className="lesson-top";let s=we.get(e.track),a=document.createElement("span");a.className="crumb",a.textContent=`${s?.title||"Lesson"} / Lesson ${Y.indexOf(e)+1} of ${Y.length}`;let i=document.createElement("span");i.className=`chip chip--${e.level==="beginner"?"easy":e.level==="advanced"?"hard":"medium"}`,i.textContent=e.level;let r=document.createElement("span");if(r.className="chip chip--muted",r.textContent=`${e.minutes} min`,o.append(a,i,r),v.completed[ne(e.id)]){let y=document.createElement("span");y.className="chip chip--easy",y.textContent="\u2713 complete",o.append(y)}let c=document.createElement("h1");c.textContent=e.title;let l=document.createElement("p");l.className="lesson-summary",l.textContent=e.summary;let d=document.createElement("ul");d.className="objectives";for(let y of e.objectives||[]){let q=document.createElement("li");q.textContent=y,d.append(q)}let h=document.createElement("label");h.className="lesson-language-switch",h.textContent="Working language ";let u=document.createElement("select");u.setAttribute("aria-label","Lesson language"),Ce(u,E),s?.language&&Object.hasOwn(te,s.language)&&(u.value=s.language,u.disabled=!0,h.title="This path runs in "+te[s.language]+"."),u.onchange=()=>{le(),E=u.value;let y=new URL(location.href);y.searchParams.set("language",E),y.searchParams.delete("course"),history.replaceState(null,"",y),xe(),fe(),Be()},h.append(u),t.append(o,c,l,h,d);let m=document.createElement("div");m.className="lesson-constellation-host",t.append(m),Pe=Gt(m,{concepts:_e,lessons:me,currentLesson:e,getCompletedIds:()=>$e(v)});let b=document.createElement("div");b.className="lesson-recall-deck";let p=Y.indexOf(e),x=Y[p+1],N=x?{href:"./learn.html?"+new URLSearchParams({lesson:x.id,language:E}),label:`Next: ${x.title}`}:null;at=Tt(b,{lessons:me,cards:ut,tracks:ge.tracks,scope:"completed",completedIds:$e(v),priorityLessonId:e.id,language:E,contextLabel:"your lessons",next:N}),t.append(b);let f=document.createElement("div");f.className="lesson-learning-loop",Se=$t(f,{next:()=>Bn(e),map:()=>({stages:Mn(),state:De(ht())})}),t.append(f),new URLSearchParams(location.search).get("recall")==="1"&&requestAnimationFrame(()=>{at?.start();let y=new URL(location.href);y.searchParams.delete("recall"),history.replaceState(null,"",y)});let g=document.createElement("div");g.className="lesson-study-board";let $=!!s?.language;At(g,{key:($?"tutorial:":"lesson:")+e.id+":"+E,surface:$?"tutorial":"lesson",context:{title:e.title,kind:$?"Tutorial":"Lesson",track:s?.title||"Learning path",language:te[E]||E,objective:e.objectives?.[0]||e.summary,actionHref:"#checkpoint-editor",actionLabel:"Jump to the checkpoint"}}),t.append(g);let k=_e[e.id];if(k){let y=document.createElement("section");y.className="universal-concept";let q=document.createElement("h2");q.textContent=k[0];let P=document.createElement("p");P.textContent=k[1];let G=document.createElement("p");G.textContent=k[2],y.append(q,P,G),t.append(y)}let C=E==="go"&&jt(e.id);C&&t.append(C);let w=document.createElement("details");w.className="lesson-walkthrough";let O=document.createElement("summary");O.textContent="Worked examples and quiz \xB7 "+(te[e.language]||"Code"),w.append(O);for(let[y,q]of(e.sections||[]).entries()){let P=Qt(q,e,y);P&&w.append(P)}if(E!=="javascript"){let q={go:tt,c:Ze,cpp:et,rust:ot,csharp:st,java:nt}[E]?.[e.id]||Xe[e.id]?.[E];if(q){let P=document.createElement("details");P.className="lesson-walkthrough",P.open=!0;let G=document.createElement("summary");G.textContent="Worked example \xB7 "+te[E],P.append(G,Qt({type:"code",language:E,code:q,caption:"Predict the output. Open the example in the editor and change one input."})),t.append(P)}}t.append(w);let H=zt(e);if(H&&E==="javascript"){let y=document.createElement("div");t.append(y),rt=Bt(y,{lesson:e,config:H,language:E})}let B=In(e);if(B&&t.append(B),t.append(Un(e)),n){let y=zn(e);y&&n.append(y),n.append(Hn(e)),n.scrollTop=0}}function zn(e){let t=document.createDocumentFragment(),n=we.get(e.track),o=document.createElement("div");o.className="workbench-lesson";let s=document.createElement("span");s.textContent=n?.title||"Learning path";let a=document.createElement("strong");a.textContent=e.title,o.append(s,a),t.append(o);let i=e.id==="rm-28-sinatra"?"sinatra":e.id.startsWith("rails-")?"rails":"";if(i){let r=document.createElement("a");r.className="weblab-callout",r.href=`./web-lab.html?framework=${i}&lesson=${encodeURIComponent(e.id)}`;let c=document.createElement("span");c.setAttribute("aria-hidden","true"),c.textContent="\u25B6";let l=document.createElement("div"),d=document.createElement("strong");d.textContent=i==="rails"?"Open the Rails request lab":"Build this in the Sinatra Web Lab";let h=document.createElement("small");h.textContent=i==="rails"?"Routes, a controller, ERB views, and a live browser preview.":"Edit routes and ERB, submit the form, and see the response in the editor.",l.append(d,h);let u=document.createElement("b");u.textContent="\u2192",u.setAttribute("aria-hidden","true"),r.append(c,l,u),t.append(r)}return t}function Hn(e){let t=e.checkpoint||{prompt:"",starter:"",expect:{kind:"self"},hints:[],solution:""},n=document.createElement("section");n.className="checkpoint";let o=document.createElement("div");o.className="checkpoint-head";let s=document.createElement("div"),a=document.createElement("p");a.className="eyebrow",a.textContent="YOUR TURN";let i=document.createElement("h2");i.textContent="Checkpoint";let r=document.createElement("p");r.textContent=t.prompt,s.append(a,i,r),o.append(s);let c=document.createElement("div");c.className="checkpoint-body";let l=document.createElement("div");l.className="checkpoint-editor",l.id="checkpoint-editor";let d=document.createElement("div");d.className="method-card-host";let h=je(d),u=document.createElement("div");u.className="checkpoint-actions";let m=document.createElement("button");m.type="button",m.className="run",m.textContent="Run & check",m.dataset.coreRun="";let b=document.createElement("button");b.type="button",b.className="text-button",b.textContent="Hint";let p=document.createElement("button");p.type="button",p.className="text-button",p.textContent="Reset";let x=document.createElement("button");x.type="button",x.className="text-button",x.textContent="Show solution";let N=document.createElement("span");N.className="run-hint",N.setAttribute("role","status");let f=document.createElement("select");f.setAttribute("aria-label","Checkpoint language"),Ce(f,E),f.hidden=!1,f.hidden=!0,u.append(m,b,p,x,N);let T=document.createElement("div");T.className="hint-list";let g=document.createElement("div");g.className="checkpoint-result",g.setAttribute("role","status");let $=document.createElement("div");$.className="solution-box",$.hidden=!0;let k=document.createElement("pre"),C=document.createElement("p");C.className="lesson-language-note",C.setAttribute("aria-live","polite");let w={c:Ze,go:tt,java:nt,cpp:et,rust:ot,csharp:st},O=!!(t.language&&t.language===E),H=()=>O?t.starter||"":(ve||E==="javascript")&&t.starter||"",B=()=>O?t.solution||"":ve||E==="javascript"?t.solution:w[E]?.[e.id]??Xe[e.id]?.[E];k.textContent=B()||"";let y=document.createElement("button");y.type="button",y.className="text-button",y.textContent="Use as my draft",y.onclick=()=>{W?.setValue(B()||""),le(),ee("Reference solution copied into the editor. Read it, then change something.")},$.append(y,k);let q=document.createElement("div");q.className="learning-workspace";let P=document.createElement("section");P.className="learning-output";let G=document.createElement("h3");G.textContent="Output & check",g.textContent="Run your code to see the result here.";let A=document.createElement("div");A.className="checkpoint-replay-host",pe=_t(A),P.append(G,g,A),q.append(l,P),c.append(C,q,d,u,T,$),n.append(o,c);function V(){l.isConnected&&(C.textContent=O?"":Qe[e.id]?.[E]||"",!O&&E!=="javascript"&&(C.textContent=[C.textContent,B()?"Use Show solution to inspect a complete reference in this language. Write your own version in the editor.":"Write a solution in this language. The JavaScript walkthrough provides the input data."].filter(Boolean).join(" ")),C.hidden=!C.textContent,W?.destroy(),h.hide(),x.hidden=!B(),k.textContent=B()||"",$.hidden=!0,x.textContent="Show solution",W=de(l,{language:E,surface:"popout",value:v.drafts[ne(e.id)]??H(),label:`${e.title} checkpoint editor`,tokenize:ke[E],autoIndent:!0,complete:S=>Te(E,W?.getValue()||"",W?.getCaret()||0,S),onReferenceUpdate:S=>{h.show({owner:S.type,name:S.method,signature:S.signature,description:S.description,example:[S.example,S.preview].filter(Boolean).join(`
`),returns:""})},onSelection:(S,I)=>{if(!W||E!=="javascript")return;let L=I?Ne(W.getValue(),W.getCaret(),"javascript",I.receiver,I.chain):null;h.show(Ae(S,L?.type||""))},onChange:()=>{h.hide(),le()}}))}f.onchange=()=>{le(),E=f.value;let S=new URL(location.href);S.searchParams.set("language",E),S.searchParams.delete("course"),history.replaceState(null,"",S),xe(),fe(),Be()},queueMicrotask(()=>{V(),Le({kind:"start",code:W?.getValue()||"",title:e.title+" \xB7 checkpoint",output:{prompt:t.prompt,expected:t.expect},host:P})});let F=null,z=0;return b.onclick=()=>{if(z>=(t.hints||[]).length){ee("No more hints. Ask the coach for a nudge.");return}let S=document.createElement("div");S.className="hint-item",S.textContent=O||E==="javascript"?t.hints[z]:Qe[e.id]?.[E]||"Follow the checkpoint requirements and inspect your output.",T.append(S),z++,b.textContent=z>=(t.hints||[]).length||!(O||E==="javascript")?"No more hints":`Hint ${z+1}`,O||E==="javascript"||(z=(t.hints||[]).length)},p.onclick=()=>{W?.setValue(H()),le(),F=null,pe?.reset(),P.classList.remove("has-replay"),g.className="checkpoint-result",g.textContent=""},x.onclick=()=>{$.hidden=!$.hidden,x.textContent=$.hidden?"Show solution":"Hide solution"},m.onclick=async()=>{if(!W)return;m.disabled=!0,N.textContent="Running in a fresh worker\u2026",g.className="checkpoint-result",g.textContent="",pe?.reset(),P.classList.remove("has-replay");let S=W.getValue(),I;try{I=await vt(null,E,S)}catch(K){I={source:S,output:"",error:K?.message||String(K),trace:null}}let L=String(I?.output||""),U=I?.trace?.error,X=I?.error,Q=typeof X=="string"?X:X?[X.type,X.message].filter(Boolean).join(": "):U?[U.type,U.message].filter(Boolean).join(": "):"";if(dt=Q?`${Q}
${L}`.trim():L,Q){F={ok:!1,code:S},N.textContent="",g.className="checkpoint-result fail",g.textContent=`${Q}${L?`

Output:
${L}`:""}`,pe?.show({expect:t.expect,output:L,trace:I?.trace,source:I?.source||S,passed:!1,milestone:"",error:Q}),P.classList.add("has-replay"),m.disabled=!1,Le({kind:"error",code:S,output:{error:Q,output:L,expected:t.expect},title:e.title+" checkpoint",host:P});return}let R=qn(t.expect||{kind:"self"},L);Le({kind:R===!0?"success":"mismatch",code:S,output:{actual:L,expected:t.expect},title:e.title+" checkpoint",host:P});let se=!!v.completed[ne(e.id)],J="";if(R===!0&&(F?.ok===!1&&F.code!==S?J="recovered":se||(J="first-pass")),F={ok:R!==!1,code:S},pe?.show({expect:t.expect,output:L,trace:I?.trace,source:I?.source||S,passed:R,milestone:J}),P.classList.add("has-replay"),R===null){if(g.className="checkpoint-result",g.textContent=`Program ran.

${lt(t.expect)}

Output:
${L||"(no output)"}`,N.textContent="Reviewed by you or the coach.",!n.querySelector("[data-mark]")){let K=document.createElement("button");K.type="button",K.className="outline",K.dataset.mark="1",K.textContent="Mark this lesson done",K.onclick=()=>{Yt(e.id),K.remove()},u.append(K)}}else R?(g.className="checkpoint-result pass",g.textContent=J==="first-pass"?"First pass. The expected and actual output match.":J==="recovered"?"Bug fixed. The expected and actual output match.":"Passed. The expected and actual output match.",N.textContent="Nice. Lesson marked complete.",Yt(e.id)):(g.className="checkpoint-result fail",g.textContent="Not yet. Compare the expected and actual output below.",N.textContent="Compare the expected and actual output closely.");if(R!==null){let K=R?`Output matched: ${(L||"(no output)").slice(0,180)}`:`Expected: ${lt(t.expect).replace(/\s+/g," ").slice(0,220)} \xB7 Got: ${(L||"(no output)").replace(/\s+/g," ").slice(0,120)}`;Et(ht(),{lessonId:e.id,lessonTitle:e.title,language:E,prompt:t.prompt,passed:R,detail:K})?.saved&&window.dispatchEvent(new Event(We))}m.disabled=!1},n}function le(){!D||!W||(he=null,v.drafts[ne(D.id)]=W.getValue(),v.lastId=D.id,clearTimeout(le.timer),le.timer=setTimeout(ce,250))}function Un(e){let t=Y.indexOf(e),n=Y[t-1],o=Y[t+1],s=document.createElement("nav");if(s.className="lesson-foot",n){let a=document.createElement("button");a.type="button",a.className="pill-button",a.textContent=`\u2190 ${n.title}`,a.onclick=()=>Ie(n.id),s.append(a)}if(o){let a=document.createElement("button");a.type="button",a.className="pill-button next",a.textContent=`Next: ${o.title} \u2192`,a.onclick=()=>Ie(o.id),s.append(a)}return s}function gt(e){let t=e==="code"?"code":"lesson";document.body.dataset.learnTab=t;for(let n of document.querySelectorAll("button[data-learn-tab]"))n.setAttribute("aria-selected",String(n.dataset.learnTab===t))}function Wn(){let e=_("#path-modal");e&&(mt(),typeof e.showModal=="function"?e.open||e.showModal():e.setAttribute("open",""),setTimeout(()=>{let t=e.querySelector(".path-modal-body"),n=e.querySelector('.lesson-link[aria-current="true"]');if(!t||!n)return;let o=t.getBoundingClientRect(),s=n.getBoundingClientRect();t.scrollTop+=(s.top-(o.top+o.height/2))/.88},30))}function ft(){let e=_("#path-modal");e&&(e.open?e.close():e.removeAttribute("open"))}var Oe=new Map;function Dn(e){if(!Ge(e))return Promise.resolve(!1);if(Oe.has(e))return Oe.get(e);let t=Rt(e).then(n=>{if(!n)return!1;for(let s of n.lessons){let a=oe.get(s.id);a&&Object.assign(a,s)}xe(),fe();let o=D&&oe.get(D.id);return o&&!D.sections&&(D=o,Be()),!0}).catch(n=>{throw Oe.delete(e),n});return Oe.set(e,t),t}var Zt=0;async function Ie(e){let t=++Zt,n=oe.get(e);if(!n)return;if(!n.sections){if(!Ge(n.track)){ee("This lesson is missing its content pack.");return}try{if(!await Dn(n.track)){ee("This lesson could not be loaded.");return}}catch(r){console.error("Could not load the lesson content.",r),ee("Could not load this lesson. Check your connection and try again.");return}if(t!==Zt)return;n=oe.get(e)}if(!n?.sections){ee("This lesson could not be loaded.");return}if(!n)return;D&&W&&(v.drafts[ne(D.id)]=W.getValue());let o=D?we.get(D.track)?.language:"",s=we.get(n.track)?.language;s&&Object.hasOwn(te,s)?E=s:o&&(E="javascript"),on=e,D=n,he=null,v.lastId=e,dt="",ce();let a=new URL(location.href);a.searchParams.set("lesson",e),a.searchParams.set("language",E),history.replaceState(null,"",a),xe(),Be(),gt("lesson");let i=_("#lesson-main");i&&(i.scrollTop=0),i?.focus?.({preventScroll:!0})}var Me=bt({context:()=>{let e=D?.checkpoint,t=re?re.isOpen():!1;return{mode:"lesson",language:t?re.getLanguage():E,title:D?D.title+(t?" \xB7 notebook":he?" \xB7 example":""):"",code:t?re.getValue():he||(W?W.getValue():""),selection:W?.getSelection?.()||"",output:t||he?"":dt,details:D?[`Track: ${we.get(D.track)?.title||""}`,`Lesson summary: ${D.summary}`,`Objectives: ${(D.objectives||[]).join("; ")}`,t?`The learner is editing "${re.getTitle()}" in the code notebook.`:"",he?"The learner asked about the example currently shown in the coach context.":"",e?`Checkpoint: ${e.prompt}`:"",e?`Expected: ${lt(e.expect||{kind:"self"})}`:""].filter(Boolean).join(`
`):""}},insert:e=>{W&&(W.insert(e),le())}});re=Pt({onAsk:({title:e})=>{Me.open(),Me.ask(`Explain this notebook example ("${e}") in plain language, then ask me one question about it.`)}});Nt({getEditor:()=>re&&re.isOpen()?re.getEditor():W});_("#path-open")?.addEventListener("click",Wn);_("#path-close")?.addEventListener("click",ft);_("#path-modal")?.addEventListener("click",e=>{e.target===e.currentTarget&&ft()});for(let e of document.querySelectorAll("button[data-learn-tab]"))e.addEventListener("click",()=>gt(e.dataset.learnTab));window.addEventListener("hashchange",()=>{location.hash==="#checkpoint-editor"&&(gt("code"),requestAnimationFrame(()=>_("#checkpoint-editor")?.scrollIntoView({block:"start",behavior:"smooth"})))});xe();fe();var Vn=new URLSearchParams(location.search),en=Vn.get("lesson"),_n=qe?Y.find(e=>oe.get(e)?.language===qe):"",tn=oe.has(en)?en:_n||(oe.has(v.lastId)?v.lastId:Y[0]?.id);tn&&Ie(tn);
