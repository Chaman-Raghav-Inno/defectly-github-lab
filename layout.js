const esc = (value) => String(value ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const money = (cents) => `$${(cents / 100).toFixed(2)}`;

const field = (name, label, values, errors, attrs = '') => `<div><label for="${name}">${label}</label>
  <input id="${name}" name="${name}" value="${esc(values[name])}" ${attrs} ${errors[name] ? `aria-invalid="true" aria-describedby="${name}-error"` : ''}>
  ${errors[name] ? `<p class="error" id="${name}-error">${errors[name]}</p>` : ''}</div>`;

const CSS = `*{box-sizing:border-box}body{margin:0;font:16px/1.5 system-ui,sans-serif;color:#1f2a24;background:#faf8f3}
a{color:#1d5c41}header,main,footer{max-width:960px;margin:auto;padding:16px}header{display:flex;flex-wrap:wrap;gap:8px 20px;align-items:center;border-bottom:1px solid #ddd8ca}
.brand{font-weight:700;font-size:20px;text-decoration:none;margin-right:auto}nav{display:flex;flex-wrap:wrap;gap:16px}.hero h1{font-size:32px;line-height:1.2;margin-bottom:0}
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(240px,1fr));gap:16px}.card{background:#fff;border:1px solid #ddd8ca;border-radius:10px;padding:16px}.card h3{margin:8px 0 0}.detail{max-width:420px}
.icon{font-size:40px}.row{display:flex;justify-content:space-between;align-items:center}button,.button{font:inherit;background:#1d5c41;color:#fff;border:1px solid #1d5c41;border-radius:6px;padding:8px 14px;cursor:pointer;text-decoration:none;display:inline-block}
.quiet{background:#fff;color:#1d5c41}input{font:inherit;padding:8px;border:1px solid #8b917f;border-radius:6px;max-width:100%}.qty{width:72px}.search{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:20px 0}
.stack{display:grid;gap:14px;max-width:420px}.stack label{display:block;font-weight:600}.stack input{width:100%}.stack button{justify-self:start}.scroll{overflow-x:auto}table{border-collapse:collapse;width:100%}th,td{text-align:left;padding:10px;border-bottom:1px solid #ddd8ca}
.totals{display:grid;grid-template-columns:auto auto;justify-content:start;gap:4px 32px}.totals dd{margin:0;text-align:right}.error{color:#a32020;margin:4px 0 0}.flash{padding:10px 14px;border-radius:6px;background:#dff0e4}.flash.bad{background:#f8dfdc}
footer{color:#5a6259;font-size:14px;margin-top:40px}.sr{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}`;

function page({ title, body, session, flash }) {
  const count = Object.values(session.cart).reduce((sum, qty) => sum + qty, 0);
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex"><title>${esc(title)} · Pinecone Supply</title><style>${CSS}</style></head><body>
<header><a class="brand" href="/">🌲 Pinecone Supply</a><nav aria-label="Main"><a href="/">Shop</a><a href="/contact">Contact</a><a href="/cart">Cart (${count})</a>
${session.user ? '<a href="/account">Account</a>' : '<a href="/login">Sign in</a>'}</nav></header>
<main>${flash ? `<p class="flash ${flash.kind === 'error' ? 'bad' : ''}" role="status">${esc(flash.message)}</p>` : ''}${body}</main>
<footer>Demo shop. Nothing here is for sale.</footer></body></html>`;
}

module.exports = { page, esc, money, field };
