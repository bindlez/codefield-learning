// Shared DOM helpers for the Learning Lab experiments.

export const $ = (selector, root = document) => root.querySelector(selector);
export const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];

export function node(tag, className, text) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (text !== undefined) element.textContent = text;
  return element;
}

export function button(label, className, onClick, type = 'button') {
  const element = node('button', className, label);
  element.type = type;
  if (onClick) element.addEventListener('click', onClick);
  return element;
}
