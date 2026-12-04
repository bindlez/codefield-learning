import{a as A}from"./route-chunk-OS6GHI4A.js";import{c as k}from"./route-chunk-3JD5WI7Q.js";import{a as v}from"./route-chunk-YDNQJ4NQ.js";import{a as O}from"./route-chunk-4MRLGGVO.js";import{p as j}from"./route-chunk-CXSKOQPZ.js";import{a as C}from"./route-chunk-RLM37Q7M.js";function x(e){let t=e.params||[],r={javascript:e.starter||"",ruby:"",python:"",python3:"",rust:"",c:"",cpp:"",csharp:"",java:"",crystal:"",go:"",elixir:"",...e.snippets||{}};return{id:String(e.number),number:e.number,title:e.title,slug:e.id,difficulty:e.difficulty,paidOnly:!1,content:`<p>${e.statement}</p>`,examples:e.examples||[],hints:e.hints||[],tags:(e.tags||[]).map(n=>({name:n,slug:n.toLowerCase().replace(/\s+/g,"-")})),snippets:r,meta:JSON.stringify({name:e.functionName,params:t,return:e.returns}),exampleTestcases:"",tests:e.tests,functionName:e.functionName,params:t,returns:e.returns,starter:e.starter,solution:e.solution,solutions:e.solutions||{},language:e.language,categoryTitle:"Codefield practice",url:e.url,source:"seed"}}function T(e,{query:t="",difficulty:r="",tag:n="",skip:i=0,limit:o=60}){let u=t.trim().toLowerCase().replace(/\s+/g,"-"),s=String(n||"").trim().toLowerCase(),a=e.filter(c=>{let l=String(c.title||"").toLowerCase().replace(/\s+/g,"-"),p=!s||c.tags.some(f=>String(f.slug||"").toLowerCase()===s||String(f.name||"").toLowerCase().replace(/\s+/g,"-")===s),m=!u||c.id===u||c.slug.includes(u)||l.includes(u)||c.tags.some(f=>String(f.slug||"").includes(u)||String(f.name||"").toLowerCase().replace(/\s+/g,"-").includes(u));return(!r||c.difficulty.toLowerCase()===r.toLowerCase())&&p&&m}),d=Number(i);return{total:a.length,questions:a.slice(d,d+Number(o)),source:"snapshot"}}var L=[{id:"two-sum",number:1,title:"Two Sum",difficulty:"Easy",tags:["Array","Hash Table"],url:"https://leetcode.com/problems/two-sum/",statement:"Given an array of integers nums and an integer target, return the indices of the two numbers that add up to target. Each input has exactly one valid pair, you may not use the same element twice, and the pair should be returned in increasing index order.",examples:[{input:"nums = [2,7,11,15], target = 9",output:"[0,1]"},{input:"nums = [3,2,4], target = 6",output:"[1,2]"}],functionName:"twoSum",params:[{name:"nums",type:"integer[]"},{name:"target",type:"integer"}],returns:{type:"integer[]"},starter:`var twoSum = function(nums, target) {
  // Return the two indices.
};`,tests:[{args:[[2,7,11,15],9],expected:[0,1]},{args:[[3,2,4],6],expected:[1,2]},{args:[[3,3],6],expected:[0,1]},{args:[[-1,-2,-3,-4],-6],expected:[1,3]},{args:[[0,4,3,0],0],expected:[0,3]}],hints:["Checking every pair works but costs O(n^2). Can you answer in one pass by remembering what you have already seen?","For each number, the value you still need is target - nums[i]. A hash map can tell you whether that value appeared earlier.","Store each value with its index as you scan, and look up the needed value before inserting the current one so a single element is never reused."],solution:`var twoSum = function(nums, target) {
  const seen = new Map();
  for (let i = 0; i < nums.length; i++) {
    const need = target - nums[i];
    if (seen.has(need)) return [seen.get(need), i];
    seen.set(nums[i], i);
  }
  return [];
};`},{id:"valid-parentheses",number:2,title:"Valid Parentheses",difficulty:"Easy",tags:["Stack","String"],url:"https://leetcode.com/problems/valid-parentheses/",statement:"Given a string s made up of round (), curly {} and square [] brackets, determine whether the brackets are valid. Brackets are valid when every opening bracket is closed by the same type, closing brackets appear in the correct order, and nothing is left open.",examples:[{input:'s = "()"',output:"true"},{input:'s = "()[]{}"',output:"true"}],functionName:"isValid",params:[{name:"s",type:"string"}],returns:{type:"boolean"},starter:`var isValid = function(s) {
  // Return true when every bracket is closed in order.
};`,tests:[{args:["()"],expected:!0},{args:["()[]{}"],expected:!0},{args:["(]"],expected:!1},{args:["([)]"],expected:!1},{args:["]"],expected:!1}],hints:["You need to remember opening brackets that are still waiting for a closer.","A stack fits: push every opening bracket and pop when a closing bracket appears.","The popped bracket must match the closer, and the stack must be empty once the string ends."],solution:`var isValid = function(s) {
  const pairs = { ')': '(', ']': '[', '}': '{' };
  const stack = [];
  for (const ch of s) {
    if (ch === '(' || ch === '[' || ch === '{') {
      stack.push(ch);
    } else if (stack.pop() !== pairs[ch]) {
      return false;
    }
  }
  return stack.length === 0;
};`},{id:"contains-duplicate",number:3,title:"Contains Duplicate",difficulty:"Easy",tags:["Array","Hash Table"],url:"https://leetcode.com/problems/contains-duplicate/",statement:"Given an array of integers nums, return true if any value appears at least twice and false if every element is distinct. An empty array has no duplicates.",examples:[{input:"nums = [1,2,3,1]",output:"true"},{input:"nums = [1,2,3,4]",output:"false"}],functionName:"containsDuplicate",params:[{name:"nums",type:"integer[]"}],returns:{type:"boolean"},starter:`var containsDuplicate = function(nums) {
  // Return true if a value repeats.
};`,tests:[{args:[[1,2,3,1]],expected:!0},{args:[[1,2,3,4]],expected:!1},{args:[[1,1,1,3,3,4,3,2,4,2]],expected:!0},{args:[[]],expected:!1},{args:[[-1,-2,-3,-1]],expected:!0}],hints:["Sorting first would put equal values next to each other. What does that cost?","A set of values seen so far answers the question in a single pass.","Return true as soon as a value is already in the set, and false after the loop ends."],solution:`var containsDuplicate = function(nums) {
  const seen = new Set();
  for (const num of nums) {
    if (seen.has(num)) return true;
    seen.add(num);
  }
  return false;
};`},{id:"best-time-to-buy-and-sell-stock",number:4,title:"Best Time to Buy and Sell Stock",difficulty:"Easy",tags:["Array","Greedy"],url:"https://leetcode.com/problems/best-time-to-buy-and-sell-stock/",statement:"You are given an array prices where prices[i] is the price of a stock on day i. Choose one day to buy and a later day to sell. Return the maximum profit you can make, or 0 when no profitable trade is possible.",examples:[{input:"prices = [7,1,5,3,6,4]",output:"5",note:"Buy at price 1 and sell at price 6."},{input:"prices = [7,6,4,3,1]",output:"0",note:"Prices only fall, so no profit is possible."}],functionName:"maxProfit",params:[{name:"prices",type:"integer[]"}],returns:{type:"integer"},starter:`var maxProfit = function(prices) {
  // Return the best profit from one buy and one later sell.
};`,tests:[{args:[[7,1,5,3,6,4]],expected:5},{args:[[7,6,4,3,1]],expected:0},{args:[[2,4,1]],expected:2},{args:[[1]],expected:0},{args:[[2,1,2,1,0,1,2]],expected:2}],hints:["Scan the days left to right and track the lowest price seen so far.","On each day the best sale today is today's price minus that running minimum.","Keep a running minimum and a running best profit, and return 0 if prices never rise."],solution:`var maxProfit = function(prices) {
  let lowest = Infinity;
  let best = 0;
  for (const price of prices) {
    if (price < lowest) {
      lowest = price;
    } else if (price - lowest > best) {
      best = price - lowest;
    }
  }
  return best;
};`},{id:"valid-anagram",number:5,title:"Valid Anagram",difficulty:"Easy",tags:["String","Hash Table"],url:"https://leetcode.com/problems/valid-anagram/",statement:"Given two strings s and t, return true if t is an anagram of s, meaning t uses exactly the same characters the same number of times, and false otherwise.",examples:[{input:'s = "anagram", t = "nagaram"',output:"true"},{input:'s = "rat", t = "car"',output:"false"}],functionName:"isAnagram",params:[{name:"s",type:"string"},{name:"t",type:"string"}],returns:{type:"boolean"},starter:`var isAnagram = function(s, t) {
  // Return true when both strings use the same letters.
};`,tests:[{args:["anagram","nagaram"],expected:!0},{args:["rat","car"],expected:!1},{args:["a","a"],expected:!0},{args:["ab","a"],expected:!1},{args:["",""],expected:!0}],hints:["If the two strings have different lengths, they cannot be anagrams.","Count how many times each character appears in the first string.","Walk the second string and decrement those counts; a missing or exhausted count means false."],solution:`var isAnagram = function(s, t) {
  if (s.length !== t.length) return false;
  const counts = new Map();
  for (const ch of s) {
    counts.set(ch, (counts.get(ch) || 0) + 1);
  }
  for (const ch of t) {
    const left = counts.get(ch) || 0;
    if (left === 0) return false;
    counts.set(ch, left - 1);
  }
  return true;
};`},{id:"maximum-subarray",number:6,title:"Maximum Subarray",difficulty:"Medium",tags:["Array","Dynamic Programming"],url:"https://leetcode.com/problems/maximum-subarray/",statement:"Given an integer array nums, find the contiguous subarray with the largest sum and return that sum. The subarray must contain at least one element, and nums may contain negative numbers.",examples:[{input:"nums = [-2,1,-3,4,-1,2,1,-5,4]",output:"6",note:"The subarray [4,-1,2,1] sums to 6."},{input:"nums = [1]",output:"1"}],functionName:"maxSubArray",params:[{name:"nums",type:"integer[]"}],returns:{type:"integer"},starter:`var maxSubArray = function(nums) {
  // Return the largest sum of a contiguous subarray.
};`,tests:[{args:[[-2,1,-3,4,-1,2,1,-5,4]],expected:6},{args:[[1]],expected:1},{args:[[5,4,-1,7,8]],expected:23},{args:[[-3,-1,-2]],expected:-1},{args:[[2,-1,2]],expected:3}],hints:["Think about the best subarray ending at each position instead of every possible start and end.","At index i the best sum ending there is either nums[i] alone or the previous best ending sum plus nums[i].","Track the largest value seen across all positions, and initialise from the first element because all values may be negative."],solution:`var maxSubArray = function(nums) {
  let best = nums[0];
  let current = nums[0];
  for (let i = 1; i < nums.length; i++) {
    current = Math.max(nums[i], current + nums[i]);
    best = Math.max(best, current);
  }
  return best;
};`},{id:"climbing-stairs",number:7,title:"Climbing Stairs",difficulty:"Easy",tags:["Math","Dynamic Programming"],url:"https://leetcode.com/problems/climbing-stairs/",statement:"You are climbing a staircase with n steps. Each move you climb either 1 or 2 steps. Return the number of distinct ways to reach the top.",examples:[{input:"n = 2",output:"2",note:"1+1 or a single 2-step move."},{input:"n = 3",output:"3"}],functionName:"climbStairs",params:[{name:"n",type:"integer"}],returns:{type:"integer"},starter:`var climbStairs = function(n) {
  // Return the number of distinct ways to reach step n.
};`,tests:[{args:[2],expected:2},{args:[3],expected:3},{args:[1],expected:1},{args:[5],expected:8},{args:[10],expected:89}],hints:["Start with the smallest cases: one step has one way, two steps have two ways.","To reach step n you arrive from step n-1 or step n-2, so the counts add together.","Only the last two counts matter, so keep two variables and loop upward instead of storing every value."],solution:`var climbStairs = function(n) {
  let previous = 1;
  let current = 1;
  for (let step = 2; step <= n; step++) {
    const next = previous + current;
    previous = current;
    current = next;
  }
  return current;
};`},{id:"binary-search",number:8,title:"Binary Search",difficulty:"Easy",tags:["Array","Binary Search"],url:"https://leetcode.com/problems/binary-search/",statement:"Given an array of integers nums sorted in ascending order and an integer target, return the index of target if it exists, otherwise return -1. Aim for O(log n) time.",examples:[{input:"nums = [-1,0,3,5,9,12], target = 9",output:"4"},{input:"nums = [-1,0,3,5,9,12], target = 2",output:"-1"}],functionName:"search",params:[{name:"nums",type:"integer[]"},{name:"target",type:"integer"}],returns:{type:"integer"},starter:`var search = function(nums, target) {
  // Return the index of target, or -1.
};`,tests:[{args:[[-1,0,3,5,9,12],9],expected:4},{args:[[-1,0,3,5,9,12],2],expected:-1},{args:[[5],5],expected:0},{args:[[5],-5],expected:-1},{args:[[1,3,5,7,9,11],11],expected:5}],hints:["Keep low and high indices that bound the part of the array still worth searching.","Compare the middle element with the target and throw away the half that cannot contain it.","Continue while low is not past high, and return -1 once the range is empty."],solution:`var search = function(nums, target) {
  let low = 0;
  let high = nums.length - 1;
  while (low <= high) {
    const mid = Math.floor((low + high) / 2);
    if (nums[mid] === target) return mid;
    if (nums[mid] < target) {
      low = mid + 1;
    } else {
      high = mid - 1;
    }
  }
  return -1;
};`},{id:"move-zeroes",number:9,title:"Move Zeroes",difficulty:"Easy",tags:["Array","Two Pointers"],url:"https://leetcode.com/problems/move-zeroes/",statement:"Given an integer array nums, move all zeroes to the end while keeping the relative order of the non-zero elements. Modify nums in place and return it; the tests compare the returned array.",examples:[{input:"nums = [0,1,0,3,12]",output:"[1,3,12,0,0]"},{input:"nums = [0]",output:"[0]"}],functionName:"moveZeroes",params:[{name:"nums",type:"integer[]"}],returns:{type:"integer[]"},starter:`var moveZeroes = function(nums) {
  // Move the zeroes to the end and return nums.
};`,tests:[{args:[[0,1,0,3,12]],expected:[1,3,12,0,0]},{args:[[0]],expected:[0]},{args:[[1,2,3]],expected:[1,2,3]},{args:[[0,0,1]],expected:[1,0,0]},{args:[[-1,0,-2,0,3]],expected:[-1,-2,3,0,0]}],hints:["Use two positions: one to read every value and one to write the non-zero values.","Copy each non-zero value to the write position and advance that position.","After the pass, fill the remaining slots from the write position to the end with zeroes, then return nums."],solution:`var moveZeroes = function(nums) {
  let write = 0;
  for (let read = 0; read < nums.length; read++) {
    if (nums[read] !== 0) {
      nums[write] = nums[read];
      write++;
    }
  }
  for (let i = write; i < nums.length; i++) {
    nums[i] = 0;
  }
  return nums;
};`},{id:"product-of-array-except-self",number:10,title:"Product of Array Except Self",difficulty:"Medium",tags:["Array","Prefix Sum"],url:"https://leetcode.com/problems/product-of-array-except-self/",statement:"Given an integer array nums, return an array answer where answer[i] is the product of every element of nums except nums[i]. Do not use division, and solve it in O(n) time.",examples:[{input:"nums = [1,2,3,4]",output:"[24,12,8,6]"},{input:"nums = [-1,1,0,-3,3]",output:"[0,0,9,0,0]"}],functionName:"productExceptSelf",params:[{name:"nums",type:"integer[]"}],returns:{type:"integer[]"},starter:`var productExceptSelf = function(nums) {
  // Return the product of all other elements for each index.
};`,tests:[{args:[[1,2,3,4]],expected:[24,12,8,6]},{args:[[-1,1,0,-3,3]],expected:[0,0,9,0,0]},{args:[[2,3]],expected:[3,2]},{args:[[1,0]],expected:[0,1]},{args:[[-1,-2,-3]],expected:[6,3,2]}],hints:["For each index, the answer is the product of everything to its left times the product of everything to its right.","Build the left-hand products in one forward pass and store them directly in the result array.","Add the right-hand products with a backward pass and a single running variable, without dividing."],solution:`var productExceptSelf = function(nums) {
  const answer = new Array(nums.length).fill(1);
  let left = 1;
  for (let i = 0; i < nums.length; i++) {
    answer[i] = left;
    left *= nums[i];
  }
  let right = 1;
  for (let i = nums.length - 1; i >= 0; i--) {
    answer[i] = answer[i] * right;
    right *= nums[i];
  }
  // Normalise negative zero so results compare cleanly with 0.
  return answer.map((value) => (value === 0 ? 0 : value));
};`}];var D=new Set(["go-count-errors","go-count-positive","go-label-score","go-max-value","go-normalize-handle","go-parse-port","go-rectangle-area","go-running-sum","go-safe-divide","go-sum-values","go-temperature","go-title-case","rails-pagination","rails-param-value","rails-render-status","rails-retry-delay","rails-slug","rails-total-cents","rails-valid-status","rm-batch-items","rm-clean-tags","rm-club-entry","rm-command-greeting","rm-counter","rm-duration","rm-extract-emails","rm-filter-logs","rm-format-prices","rm-gem-names","rm-grade","rm-html-links","rm-introduction","rm-leaderboard","rm-line-stats","rm-line-total","rm-numbered-list","rm-order-summary","rm-palindrome","rm-parse-integer","rm-parse-options","rm-query-value","rm-route-response","rm-shout","rm-temperature-average","rm-todo-report","rm-url-origin","rm-valid-events","rm-word-index","rm-word-slice","rsm-async-sum","rsm-bank-balance","rsm-boxed-sum","rsm-chunk-sums","rsm-collatz","rsm-common-prefix","rsm-discount-total","rsm-duration-format","rsm-evaluate","rsm-first-word","rsm-fizzbuzz","rsm-flags","rsm-greet","rsm-log-counts","rsm-median","rsm-min-max","rsm-order-total","rsm-pair-sum","rsm-parse-total","rsm-retry-delay","rsm-rpn","rsm-shape-areas","rsm-shared-total","rsm-slugify","rsm-sum-squares","rsm-swap-pairs","rsm-threaded-total","rsm-top-k","rsm-top-words","rsm-truncate","rsm-unchecked-read","rsm-unique-words","rsm-version-compare","ruby-account-ledger","ruby-csv-total","ruby-dynamic-config","ruby-even-squares","ruby-gem-names","ruby-greeting","ruby-group-anagrams","ruby-json-metrics","ruby-longest-word","ruby-normalize-tag","ruby-query-params","ruby-queue-total","ruby-running-balance","ruby-safe-divide","ruby-shipping-fee","ruby-titleize","ruby-valid-price-total","ruby-word-frequency","ruby-word-report","rust-count-errors","rust-even-squares","rust-first-word","rust-grade-label","rust-largest","rust-longest-word","rust-normalize-handle","rust-parallel-sum","rust-parse-port","rust-rectangle-area","rust-running-sum","rust-temperature"]);var w;async function Y(){return w||(w=fetch(new URL("./catalog.json",import.meta.url)).then(async e=>{if(!e.ok)throw Error("Could not read the bundled catalog.");return(await e.json()).questions}).catch(e=>{throw w=null,e})),w}async function ye(e,t,r){let n=new URLSearchParams(t);if(e!=="problems"){let c=(n.get("slug")||n.get("q")||"").trim(),l=k.find(f=>f.id===c),p=[];if(!l&&D.has(c))try{p=(await import("./route-chunk-3TTDGC5F.js")).bundledProblems}catch{p=[]}let m=l||p.find(f=>f.id===c);if(m)return{...x(m),id:m.id,slug:m.id,source:l?"authored":"sdk"};try{let g=JSON.parse(localStorage.getItem("codefield.authored.problems.v1")||"[]").find(h=>h.id===c);if(g){let h=O(g);return{...x(h),id:h.id,slug:h.id,source:"authored",content:"<p>"+h.statement.replace(/[&<>"]/g,K=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"})[K]).replace(/\n/g,"<br>")+"</p>"}}}catch{}}try{let c=await fetch("/api/leetcode/"+e+"?"+n,{signal:r});if(c.ok&&c.headers.get("content-type")?.includes("application/json"))return await c.json()}catch(c){if(r?.aborted)throw c}let i=await Y();if(e==="problems")return T(i,Object.fromEntries(n));let o=(n.get("slug")||n.get("q")||"").trim().toLowerCase(),u=o.match(/^https?:\/\/(?:www\.)?leetcode\.com\/problems\/([\w-]+)/)?.[1]||o,s=i.find(c=>c.slug===u||c.id===u);if(!s)throw Error("No matching problem. Try its number, slug or LeetCode URL.");let a=L.find(c=>c.id===s.slug);if(a)return x(a);let d=s.paidOnly?"Open this problem on LeetCode with your Premium account.":"Open on LeetCode to read the statement. Run the Codefield workspace server for live statement imports.";return{...s,source:"snapshot",content:d,url:"https://leetcode.com/problems/"+s.slug+"/"}}var Q={integer:["int","Int32"],double:["double","Float64"],string:["String","String"],boolean:["boolean","Bool"]};function _(e,t){if(!t)return"";if(t.endsWith("[]")){let r=_(e,t.slice(0,-2));return r&&(e==="java"?r+"[]":"Array("+r+")")}return Q[t]?.[e==="java"?0:1]||""}var S=e=>e.replace(/[A-Z]/g,t=>"_"+t.toLowerCase());function N(e,t){if(!t?.functionName||!/^\w+$/.test(t.functionName)||[...t.params,t.returns].some(n=>!_(e,n.type)))return"";let r=t.params.map(n=>e==="java"?_(e,n.type)+" "+n.name:S(n.name)+" : "+_(e,n.type)).join(", ");return e==="java"?`class Solution {
    public `+_(e,t.returns.type)+" "+t.functionName+"("+r+`) {
        throw new UnsupportedOperationException();
    }
}`:"def "+S(t.functionName)+"("+r+") : "+_(e,t.returns.type)+`
  raise "Implement solution"
end`}function z(e,t,r){if(t.endsWith("[]")&&Array.isArray(r)){let n=t.slice(0,-2),i=r.map(o=>z(e,n,o)).join(",");return e==="java"?"new "+_(e,t)+"{"+i+"}":"["+i+"] of "+_(e,n)}if(t==="string"&&typeof r=="string"){let n=[...new TextEncoder().encode(r)];return e==="java"?"new String(new byte[]{"+n.map(i=>"(byte)"+i).join(",")+"},java.nio.charset.StandardCharsets.UTF_8)":"String.new(Bytes["+n.map(i=>i+"_u8").join(",")+"])"}if(t==="boolean"&&typeof r=="boolean"||t==="integer"&&Number.isInteger(r)||t==="double"&&Number.isFinite(r))return String(r);throw Error("Unsupported value")}function I(e,t,r,n){if(!N(e,r)||!r.tests?.length)return null;let i=e==="java",o=i?r.functionName:S(r.functionName);if(!new RegExp("\\b"+o+"\\b").test(t))return null;let u=t;n&&!/\/\*|"""|<<-/.test(u)&&(u=u.split(`
`).map((c,l)=>i?c.replace(/^(\s*(?:int|double|boolean) (\w+) = )([^;{}"']+);$/,(p,m,f,g)=>m+'CfTrace.value("L'+(l+1)+" "+f+'",'+g+");"):c.replace(/^(\s*)(\w+) = ([^;{}"'#]+)$/,(p,m,f,g)=>m+f+" = ("+g+').tap { |cf_v| cf_step("L'+(l+1)+" "+f+'",cf_v) }')).join(`
`));let s=[];try{for(let c of r.tests){let l=r.params.map((p,m)=>z(e,p.type,c.args[m])).join(",");s.push(i?'System.out.println("__CODEFIELD_CASE__"+CfTrace.json(new Solution().'+o+"("+l+")));":'puts "__CODEFIELD_CASE__" + '+o+"("+l+").to_json")}}catch{return null}if(!i)return`require "json"
module CfCounter
 class_property count = 0
end
def cf_step(label,value)
 if CfCounter.count < 120
  puts "[step] #{label} = #{value}"
  CfCounter.count += 1
 end
end
`+u+`
`+s.join(`
`);let a=(u.match(/^\s*import [^;]+;/gm)||[]).join(`
`);return u=u.replace(/^\s*import [^;]+;/gm,"").replace(/public\s+class\s+Solution\b/,"class Solution"),`import java.util.*;
`+a+`
class Main {public static void main(String[] args){`+s.join(`
`)+`}}
`+u+`
`+'class CfTrace {static int count;static <T>T value(String name,T v){if(count++<120)System.out.println("[step] "+name+" = "+v);return v;} static String json(Object v){if(v==null)return "null";if(v.getClass().isArray()){StringJoiner s=new StringJoiner(",","[","]");for(int i=0;i<java.lang.reflect.Array.getLength(v);i++)s.add(json(java.lang.reflect.Array.get(v,i)));return s.toString();}if(v instanceof String s){StringBuilder b=new StringBuilder().append((char)34);for(char c:s.toCharArray()){if(c<32)b.append(String.format("\\\\u%04x",(int)c));else{if(c==34||c==92)b.append((char)92);b.append(c);}}return b.append((char)34).toString();}return v.toString();}}'}var E={integer:"int",boolean:"bool",double:"double",string:"char *"},q=`#include <stdio.h>
#include <stdbool.h>
#include <string.h>
#include <stdlib.h>
#include <math.h>
`;function b(e){let t=e?.endsWith("[]"),r=t?e.slice(0,-2):e;return Object.hasOwn(E,r)?{base:r,array:t,type:E[r]+(t?" *":"")}:null}function $(e){if(!Array.isArray(e?.params)||!b(e.returns?.type))return"";let t=/^[A-Za-z_]\w*$/;if(!t.test(e.functionName)||e.params.some(n=>!t.test(n.name)||!b(n.type)))return"";let r=e.params.flatMap(n=>b(n.type).array?[b(n.type).type+" "+n.name,"int "+n.name+"Size"]:[b(n.type).type+" "+n.name]);return b(e.returns.type).array&&r.push("int *returnSize"),b(e.returns.type).type+" "+e.functionName+"("+(r.join(", ")||"void")+")"}function F(e){let t=$(e);return t?q+`
`+t+` {
    `+(b(e.returns.type).array?`*returnSize = 0;
    `:"")+`return 0;
}`:""}function X(e,t){return e==="integer"&&Number.isInteger(t)&&t>=-2147483648&&t<=2147483647||e==="double"&&Number.isFinite(t)||e==="boolean"&&typeof t=="boolean"?String(t):e==="string"&&typeof t=="string"&&!t.includes("\0")?'"'+Array.from(new TextEncoder().encode(t),r=>"\\"+r.toString(8).padStart(3,"0")).join("")+'"':null}var ee=String.raw`static void cf_string(const char *s) {
    if (!s) { fputs("null", stdout); return; }
    putchar('"');
    for (const unsigned char *p=(const unsigned char *)s; *p; ++p) {
        if (*p < 32) printf("\\u%04x", (unsigned)*p);
        else { if (*p=='"' || *p=='\\') putchar('\\'); putchar(*p); }
    }
    putchar('"');
}`;function J(e,t){return e==="string"?"cf_string("+t+");":e==="boolean"?"fputs("+t+' ? "true" : "false",stdout);':'printf("'+(e==="double"?"%.17g":"%d")+'",'+t+");"}function R(e,t,r=!1){if(!$(t)||!t.tests?.length||!new RegExp("\\b"+t.functionName+"\\s*\\(").test(e))return null;let n=b(t.returns.type),i=[];for(let u of t.tests){if(u.args?.length!==t.params.length)return null;let s=[],a=[];for(let[d,c]of t.params.entries()){let{base:l,array:p}=b(c.type),m="arg"+d,f=u.args[d];if(p&&!Array.isArray(f))return null;let g=(p?f:[f]).map(h=>X(l,h));if(g.includes(null))return null;l==="string"&&(g.forEach((h,y)=>s.push("char "+m+"s"+y+"[] = "+h+";")),g.forEach((h,y)=>g[y]=m+"s"+y)),s.push(E[l]+" "+m+(p?"[] = {"+(g.join(",")||"0")+"}":" = "+g[0])+";"),a.push(m),p&&a.push(String(g.length))}n.array&&(s.push("int size=0;"),a.push("&size")),s.push(n.type+" result="+t.functionName+"("+a.join(",")+");",'puts("");','fputs("__CODEFIELD_CASE__",stdout);'),n.array?s.push("if(size<0 || (size && !result))return 1;","putchar(91); for(int j=0;j<size;++j){if(j)putchar(44);"+J(n.base,"result[j]")+"} putchar(93);"):s.push(J(n.base,"result")),i.push(`{
`+s.join(`
`)+`
puts("");
}`)}let o=r?A(e):e;return q+o+`
`+(n.base==="string"?ee:"")+`
int main(void){
`+i.join(`
`)+`
}
`}function te(e){return e.includes("`")||e.includes("/*")||e.includes("codefieldObserve")?e:`import codefieldObserveAtomic "sync/atomic"
`+e.split(`
`).map((r,n)=>{let i=/^(\s*)([a-zA-Z_]\w*)\s*:=\s*([\w.\s+*/%<>=!&|()\[\]-]+)$/.exec(r);return!i||i[2]==="_"||!/[\w)\]]$/.test(i[3].trim())||i[3].includes("//")?r:r+`
`+i[1]+"codefieldObserve("+JSON.stringify("L"+(n+1)+" "+i[2])+", "+i[2]+")"}).join(`
`)+`
var codefieldObserveCount int64
func codefieldObserve(label string, value any) {
    if codefieldObserveAtomic.AddInt64(&codefieldObserveCount,1) > 120 { return }
    switch v := value.(type) {
    case int, float64, bool, string:
        fmt.Printf("[step] %s = %v\\n", label, v)
    default:
        fmt.Printf("[step] %s (%T)\\n", label, value)
    }
}`}function P(e,t,r=!1){let n=o=>o?.endsWith("[]")?"[]"+n(o.slice(0,-2)):{integer:"int",double:"float64",boolean:"bool",string:"string"}[o]||"";if(!/^[A-Za-z_]\w*$/.test(t?.functionName||"")||!t.tests?.length||t.params.some(o=>!n(o.type))||!n(t.returns?.type)||/\b(?:package|import)\b/.test(e))return null;let i=t.tests.map(o=>{if(o.args.length!==t.params.length)throw Error("Example argument count does not match the signature.");return`{
${t.params.map((s,a)=>`var arg${a} ${n(s.type)}; if err := json.Unmarshal([]byte(${JSON.stringify(JSON.stringify(o.args[a]))}), &arg${a}); err != nil { panic(err) }`).join(`
`)}
value := ${t.functionName}(${t.params.map((s,a)=>"arg"+a).join(", ")})
encoded, err := json.Marshal(value); if err != nil { panic(err) }; fmt.Println("__CODEFIELD_CASE__"+string(encoded))
}`});return`package main
import ("encoding/json"; "fmt")
`+(r?te(e):e)+`
func main(){
`+i.join(`
`)+`
}`}function W(e){if(Array.isArray(e))return"["+e.map(W).join(", ")+"]";if(typeof e=="string")return"<<"+Array.from(new TextEncoder().encode(e)).join(", ")+">>";if(typeof e=="boolean"||Number.isFinite(e))return String(e);throw Error("Unsupported Elixir example input")}function Z(e,t){if(!/^[a-zA-Z_]\w*$/.test(t?.functionName||"")||!t.tests?.length||[...t.params||[],t.returns].some(i=>!i||!/^(integer|string|double|boolean)(\[\])*$/.test(i.type)))return null;let r=t.functionName.replace(/[A-Z]/g,i=>"_"+i.toLowerCase()),n=`defmodule CodefieldJSON do
  def encode(v) when is_list(v), do: "[" <> Enum.map_join(v, ",", &encode/1) <> "]"
  def encode(v) when is_binary(v) do
    escaped = for <<c::utf8 <- v>>, into: "", do: escape(c)
    <<34>> <> escaped <> <<34>>
  end
  def encode(nil), do: "null"
  def encode(v) when is_number(v) or is_boolean(v), do: to_string(v)
  defp escape(c) when c in [34, 92], do: <<92, c>>
  defp escape(c) when c < 32, do: <<92, 117>> <> String.pad_leading(Integer.to_string(c, 16), 4, "0")
  defp escape(c), do: <<c::utf8>>
end`;try{let i=t.tests.map(o=>'IO.puts("__CODEFIELD_CASE__" <> CodefieldJSON.encode(Solution.'+r+"("+o.args.map(W).join(", ")+")))");return[e,n,...i].join(`
`)}catch{return null}}var M={rust:{integer:"i32",boolean:"bool",string:"String",double:"f64"},cpp:{integer:"int",boolean:"bool",string:"std::string",double:"double"},csharp:{integer:"int",boolean:"bool",string:"string",double:"double"}};function U(e,t){if(t.endsWith("[]")){let r=U(e,t.slice(0,-2));return e==="rust"?"Vec<"+r+">":e==="cpp"?"std::vector<"+r+">":r+"[]"}return M[e][t]}function B(e,t,r){if(t.endsWith("[]")&&Array.isArray(r)){let n=r.map(i=>B(e,t.slice(0,-2),i)).join(",");return e==="rust"?"vec!["+n+"]":(e==="cpp"?"":"new ")+U(e,t)+"{"+n+"}"}if(t==="boolean"&&typeof r=="boolean"||t==="integer"&&Number.isInteger(r)&&Math.abs(r)<=2147483647)return String(r);if(t==="double"&&Number.isFinite(r))return Number.isInteger(r)?r+".0":String(r);if(t==="string"&&typeof r=="string"){let n=[...new TextEncoder().encode(r)].join(",");return e==="rust"?"String::from_utf8(vec!["+n+"]).unwrap()":e==="csharp"?"System.Text.Encoding.UTF8.GetString(new byte[]{"+n+"})":'std::string("'+[...new TextEncoder().encode(r)].map(o=>"\\"+o.toString(8).padStart(3,"0")).join("")+'",'+new TextEncoder().encode(r).length+")"}throw new TypeError("Unsupported example value")}var re=["#include <bits/stdc++.h>","using namespace std;","template<class T> void cf_emit(const T& v){std::cout<<std::boolalpha<<std::setprecision(17)<<v;}",'void cf_emit(const string& s){cout<<char(34);for(unsigned char c:s){if(c<32) cout<<"\\\\u00"<<hex<<setw(2)<<setfill(char(48))<<int(c)<<dec;else {if(c==34 || c==92)cout<<char(92);cout<<c;}}cout<<char(34);}','template<class T> void cf_emit(const vector<T>& a){cout<<"[";bool first=true;for(const T& x:a){if(!first)cout<<",";cf_emit(x);first=false;}cout<<"]";}'].join(`
`),ne=["struct Solution;","trait CfJson {fn cf_json(&self)->String;}","macro_rules! cf_scalar {($t:ty)=>{impl CfJson for $t {fn cf_json(&self)->String {self.to_string()}}};}","cf_scalar!(i32); cf_scalar!(bool); cf_scalar!(f64);",`impl CfJson for String {fn cf_json(&self)->String {let mut s=String::from("\\""); for c in self.chars(){match c {'"'|'\\\\'=>{s.push('\\\\');s.push(c)}, c if (c as u32)<32=>s.push_str(&format!("\\\\u{:04x}",c as u32)), _=>s.push(c)}} s.push('"');s}}`,'impl<T:CfJson> CfJson for Vec<T>{fn cf_json(&self)->String {format!("[{}]",self.iter().map(|x|x.cf_json()).collect::<Vec<_>>().join(","))}}'].join(`
`);function se(e,t){if(/\/\*|\\\r?\n|R"|@"|"""|r#*"/.test(t))return t;let r=e==="rust"?/^(\s*let\s+(?:mut\s+)?)(\w+)(\s*(?::\s*(?:i32|usize|bool|f64))?\s*=\s*)([^;{}"']+);(\s*)$/:/^(\s*(?:int|double|bool)\s+)(\w+)(\s*=\s*)([^;{}"']+);(\s*)$/;return t.split(`
`).map((n,i)=>n.replace(r,(o,u,s,a,d,c)=>{let l="L"+(i+1)+" "+s;if(e==="rust"){let p=a.includes(":")||/^-?\d+(?:i32|usize)?$|^(true|false)$/.test(d.trim())?' = {}", cf_value':'"';return u+s+a+"{ let cf_value = "+d+'; if cf_tick() { println!("[step] '+l+p+"); } cf_value };"+c}return e==="csharp"?u+s+a+'CfTrace.Value("'+l+'", '+d+");"+c:u+s+a+'cf_value("'+l+'", ('+d+"));"+c})).join(`
`)}function V(e,t,r,n=!1){if(e==="c")return R(t,r,n);if(e==="go")return P(t,r,n);if(e==="elixir")return Z(t,r);if(e==="java"||e==="crystal")return I(e,t,r,n);if(!Object.hasOwn(M,e)||!/^[A-Za-z_]\w*$/.test(r?.functionName||"")||!r.tests?.length)return null;let i=r.params||[];if([...i,r.returns].some(d=>!d||!/^(integer|string|double|boolean)(\[\])*$/.test(d.type)))return null;let o=r.functionName,u=e==="rust"?o.replace(/[A-Z]/g,d=>"_"+d.toLowerCase()):e==="csharp"?o[0].toUpperCase()+o.slice(1):o;if(!new RegExp("\\b"+u+"\\s*\\(").test(t))return null;let s=[];for(let d of r.tests){if(d.args?.length!==i.length)return null;let c;try{c=i.map((g,h)=>B(e,g.type,d.args[h]))}catch{return null}let l=c.map((g,h)=>(e==="rust"?"let ":e==="cpp"?"auto ":"var ")+"arg"+h+" = "+g+";").join(`
`),p=i.map((g,h)=>"arg"+h).join(","),m=(e==="rust"?"Solution::":e==="cpp"?"Solution().":"new Solution().")+u+"("+p+")",f=e==="rust"?"let result="+m+'; println!("__CODEFIELD_CASE__{}",result.cf_json());':e==="cpp"?"auto result="+m+'; cout<<"__CODEFIELD_CASE__"; cf_emit(result);cout<<endl;':"var result="+m+';System.Console.WriteLine("__CODEFIELD_CASE__"+CfOutput.Json(result));';s.push(`{
`+l+`
`+f+`
}`)}let a=n?se(e,t):t;return e==="cpp"?re+`
static int cf_count=0; template<class T> T cf_value(const char* label,T v){if(cf_count++<120)cout<<"[step] "<<label<<" = "<<v<<endl;return v;}
`+a+`
int main(){`+s.join(`
`)+"}":e==="rust"?ne+`
fn cf_tick()->bool{use std::sync::atomic::{AtomicUsize,Ordering}; static N:AtomicUsize=AtomicUsize::new(0); N.fetch_add(1,Ordering::Relaxed)<120}
`+a+`
fn main(){`+s.join(`
`)+"}":`using System;
using System.Collections.Generic;
using System.Linq;
`+a+`
static class CfTrace {static int count;public static T Value<T>(string label,T value){if(count++<120)Console.WriteLine("[step] "+label+" = "+value);return value;}}
static class CfOutput {public static string Json(object v){if(v is string s)return ((char)34)+System.Text.Json.JsonEncodedText.Encode(s).ToString()+((char)34);if(v is System.Collections.IEnumerable seq)return "["+string.Join(",",seq.Cast<object>().Select(Json))+"]";if(v is bool b)return b?"true":"false";return System.Convert.ToString(v,System.Globalization.CultureInfo.InvariantCulture);}}
class CfProgram {static void Main(){`+s.join(`
`)+"}}"}var ie=`
class ListNode:
    def __init__(self, val=0, next=None):
        self.val, self.next = val, next
class TreeNode:
    def __init__(self, val=0, left=None, right=None):
        self.val, self.left, self.right = val, left, right

def __cf_node_arg(value, kind):
    if kind not in ('TreeNode', 'ListNode'):
        return value
    if kind == 'ListNode':
        head = None
        for item in reversed(value or []):
            head = ListNode(item, head)
        return head
    values = iter(value or [])
    first = next(values, None)
    if first is None:
        return None
    root = TreeNode(first)
    queue = deque([root])
    while queue:
        parent = queue.popleft()
        for field in ('left', 'right'):
            item = next(values, None)
            if item is not None:
                child = TreeNode(item)
                setattr(parent, field, child)
                queue.append(child)
    return root

def __cf_node_result(root, kind):
    if kind not in ('TreeNode', 'ListNode'):
        return root
    out, seen, queue = [], set(), deque([root])
    while queue:
        node = queue.popleft()
        if node is None:
            if kind == 'TreeNode':
                out.append(None)
            continue
        if id(node) in seen:
            raise ValueError('Returned structure contains a cycle or repeated node')
        seen.add(id(node))
        out.append(node.val)
        queue.extend((node.left,node.right) if kind == 'TreeNode' else (node.next,))
    while out and out[-1] is None:
        out.pop()
    return out
`,oe=`
class ListNode
  attr_accessor :val, :next
  def initialize(val=0, tail=nil)
    @val, @next = val, tail
  end
end
class TreeNode
  attr_accessor :val, :left, :right
  def initialize(val=0, left=nil, right=nil)
    @val, @left, @right = val, left, right
  end
end
def __cf_node_arg(values, kind)
  return values unless %w[ListNode TreeNode].include?(kind)
  return Array(values).reverse_each.reduce(nil) { |tail, v| ListNode.new(v,tail) } if kind == 'ListNode'
  return nil if values.nil? || values[0].nil?
  root = TreeNode.new(values[0])
  queue = [root]
  index = 1
  queue.each do |parent|
    [:left=, :right=].each do |field|
      value = values[index]
      index += 1
      unless value.nil?
        child = TreeNode.new(value)
        parent.public_send(field, child)
        queue << child
      end
    end
  end
  root
end
def __cf_node_result(root, kind)
  return root unless %w[ListNode TreeNode].include?(kind)
  out, queue, seen = [], [root], {}
  queue.each do |node|
    if node.nil?
      out << nil if kind == 'TreeNode'
      next
    end
    raise 'Returned structure contains a cycle or repeated node' if seen[node.object_id]
    seen[node.object_id] = true
    out << node.val
    queue.concat(kind == 'TreeNode' ? [node.left, node.right] : [node.next])
  end
  out.pop while !out.empty? && out.last.nil?
  out
end
`;function G(e,t,r,{trace:n=!0,instrument:i=null}={}){if(t=C(e,t),!["ruby","python"].includes(e)||!r?.tests?.length||!Array.isArray(r.params))return null;let o=e==="python",u=o?`from typing import *
from collections import *
`:"",s=n&&i?i(e,t):t,a=r.params.map(y=>y.type),d=r.returns?.type||"",c=y=>y==="TreeNode"||y==="ListNode",l=[...a,d].some(c);if([...a,d].some(y=>/Node|NestedInteger/.test(y)&&!c(y)))return null;let p=r.functionName;if(!/^[a-zA-Z_]\w*$/.test(p))return null;let m=JSON.stringify(r.tests.map(y=>y.args));if(o)return u+(l?ie:"")+s+`
import json as __cf_json
__cf_call = getattr(Solution(), `+JSON.stringify(p)+') if "Solution" in globals() else globals()['+JSON.stringify(p)+`]
for __cf_case in __cf_json.loads(`+JSON.stringify(m)+`):
    __cf_args = `+(l?"[__cf_node_arg(v,t) for v,t in zip(__cf_case,"+JSON.stringify(a)+")]":"__cf_case")+`
    print("__CODEFIELD_CASE__" + __cf_json.dumps(`+(l?"__cf_node_result(__cf_call(*__cf_args),"+JSON.stringify(d)+")":"__cf_call(*__cf_args)")+"))";let g="JSON.parse(["+[...new TextEncoder().encode(m)].join(",")+'].pack("C*").force_encoding("UTF-8"))',h="method(:"+p.replace(/[A-Z]/g,y=>"_"+y.toLowerCase())+").call(*__cf_args)";return`require "json"
`+(l?oe:"")+s+`
`+g+`.each do |__cf_case|
  __cf_args = __cf_case`+(l?".zip("+JSON.stringify(a)+").map { |v,t| __cf_node_arg(v,t) }":"")+`
  puts "\\n__CODEFIELD_CASE__" + JSON.generate(`+(l?"__cf_node_result("+h+","+JSON.stringify(d)+")":h)+`)
end`}function Ie(e,t,r,n=!1){let i=(e.output||"").split(/\r?\n/),o=i.findIndex(a=>a.startsWith("__CODEFIELD_CASE__")),u=e.ok?"Example ran":"Execution failed",s="";if(o>=0)try{let a=JSON.parse(i[o].slice(18)),d=t.known===!1?null:v(a,t.expected,r,n);u=d===null?"Self-check":d?"Example passes \u2713":"Example does not pass",s="Returned  "+JSON.stringify(a)+(d===null?"":`
Expected  `+JSON.stringify(t.expected)),i.splice(o,1)}catch{u="Could not read the returned value"}return{verdict:u,text:["Input  "+JSON.stringify(t.args),i.join(`
`).trim(),s,e.error].filter(Boolean).join(`

`).slice(0,16e3)}}function Je(e,t,r,n=!1){let i=(e.output||"").split(/\r?\n/),o=[],u=[];for(let l of i){if(!l.startsWith("__CODEFIELD_CASE__")){l&&u.push(l);continue}let p=t[o.length];if(p)try{let m=JSON.parse(l.slice(18)),f=p.known===!1?null:v(m,p.expected,r,n);o.push({actual:m,passed:f,expected:p.expected,input:p.args})}catch{return{verdict:"Could not read example output",text:u.join(`
`)}}}let s=o.filter(l=>l.passed!==null),a=s.filter(l=>l.passed).length,d=e.ok?`${a}/${s.length} known examples pass${o.length<t.length?" \xB7 incomplete":""}`:"Execution failed",c=o.map((l,p)=>`Example ${p+1} \xB7 ${l.passed===null?"self-check":l.passed?"passes":"needs work"}
Input ${JSON.stringify(l.input)}
Returned ${JSON.stringify(l.actual)}${l.passed===null?"":`
Expected `+JSON.stringify(l.expected)}`).join(`

`);return{verdict:d,text:[c,u.join(`
`),e.error].filter(Boolean).join(`

`).slice(0,24e3),results:o}}function ae(e,t,r){return["rust","c","cpp","csharp","java","crystal","go","elixir"].includes(e)?V(e,t,r):G(e,t,r,{trace:!1})}async function qe(e,t,r,{signal:n}={}){let i=ae(e,t,r);if(!i)return null;let o=await j(e,i,{signal:n});if(!o.ok)return{error:o.error||o.stderr||"Execution failed.",output:o.output||"",stderr:o.stderr||"",results:[]};let u=(o.output||"").split(/\r?\n/).filter(s=>s.startsWith("__CODEFIELD_CASE__"));if(u.length!==r.tests.length)return{error:"The program did not return all example results.",output:(o.output||"").split(/\r?\n/).filter(s=>!s.startsWith("__CODEFIELD_CASE__")).join(`
`),stderr:o.stderr||"",results:[]};try{return{output:(o.output||"").split(/\r?\n/).filter(s=>!s.startsWith("__CODEFIELD_CASE__")).join(`
`),stderr:o.stderr||"",results:u.map((s,a)=>{let d=JSON.parse(s.slice(18)),c=r.tests[a];return{index:a,input:JSON.stringify(c.args),actual:d,expected:c.expected,passed:c.known===!1?null:v(d,c.expected,r.returns?.type,r.unordered===!0)}})}}catch(s){return{error:"Could not read example results: "+s.message,output:o.output||"",stderr:o.stderr||"",results:[]}}}function H(e,t){if(e==="c")return F(t);if(e==="java"||e==="crystal")return N(e,t);if(!["rust","cpp","csharp"].includes(e)||!t?.functionName)return"";let r={integer:["i32","int","int"],string:["String","string","string"],boolean:["bool","bool","bool"],double:["f64","double","double"]},n=["rust","cpp","csharp"].indexOf(e);function i(a){if(a.endsWith("[]")){let d=i(a.slice(0,-2));return d&&["Vec<"+d+">","vector<"+d+">",d+"[]"][n]}return r[a]?.[n]}if([...t.params,t.returns].some(a=>!i(a.type)))return"";let o=i(t.returns.type),u=t.functionName,s=t.params.map(a=>n===0?a.name+": "+i(a.type):i(a.type)+" "+a.name).join(", ");return n===0?`impl Solution {
    pub fn `+u.replace(/[A-Z]/g,a=>"_"+a.toLowerCase())+"("+s+") -> "+o+` {
        todo!()
    }
}`:n===1?`class Solution {
public:
    `+o+" "+u+"("+s+`) {
        return {};
    }
};`:`public class Solution {
    public `+o+" "+u[0].toUpperCase()+u.slice(1)+"("+s+`) {
        throw new NotImplementedException();
    }
}`}var ue={javascript:["javascript"],ruby:["ruby"],python:["python","python3"],rust:["rust"],c:["c"],cpp:["cpp"],csharp:["csharp"],java:["java"],crystal:["crystal"],go:["go","golang"],elixir:["elixir"]};function Ze(e,t,r){let n=ue[r]||[r],i=Object.keys(e.snippets||{}).length>0,o=n.map(s=>e.snippets?.[s]).find(Boolean)||(!i&&r==="javascript"?e.starter:"");if(o)return o;if(!t?.functionName||!/^[A-Za-z_]\w*$/.test(t.functionName))return"";let u=(t.params||[]).map(s=>s.name);if(u.some(s=>!/^[A-Za-z_]\w*$/.test(s)))return"";if(r==="elixir")return`defmodule Solution do
  def `+t.functionName.replace(/[A-Z]/g,s=>"_"+s.toLowerCase())+"("+u.join(", ")+`) do
    raise "Implement solution"
  end
end`;if(r==="go"){let s=a=>a.endsWith("[]")?"[]"+s(a.slice(0,-2)):{integer:"int",double:"float64",boolean:"bool",string:"string"}[a]||"";return[...t.params,t.returns].some(a=>!s(a.type)||s(a.type).endsWith("[]"))?"":"func "+t.functionName+"("+t.params.map(a=>a.name+" "+s(a.type)).join(", ")+") "+s(t.returns.type)+` {
    panic("Implement solution")
}`}return r==="ruby"?"def "+t.functionName.replace(/[A-Z]/g,s=>"_"+s.toLowerCase())+"("+u.join(", ")+`)
  # Write your solution here
end`:r==="python"?`class Solution:
    def `+t.functionName+"(self"+(u.length?", "+u.join(", "):"")+`):
        # Write your solution here
        pass`:H(r,t)}export{Y as a,ye as b,V as c,G as d,Ie as e,Je as f,ae as g,qe as h,Ze as i};
