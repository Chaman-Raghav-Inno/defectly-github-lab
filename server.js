const http = require('node:http');
const crypto = require('node:crypto');
const { COUPONS, findProduct, search, totals, setQuantity, isEmail } = require('./shop');
const { page, esc, money, field } = require('./layout');

const PORT = process.env.PORT || 3000;
const COMMIT = process.env.RAILWAY_GIT_COMMIT_SHA || 'local';
// A public demo login for a site that stores nothing real.
const DEMO = { email: 'demo@pinecone.example', password: 'Pinecone123!', name: 'Demo Shopper' };

// Everything lives in memory, per visitor, and is gone after a restart.
const MAX_SESSIONS = 5000;
const sessions = new Map();

function sessionOf(req, res) {
  const sid = /(?:^|;\s*)sid=([a-f0-9]{32})/.exec(req.headers.cookie || '')?.[1];
  if (sid && sessions.has(sid)) return sessions.get(sid);
  const id = crypto.randomBytes(16).toString('hex');
  if (sessions.size >= MAX_SESSIONS) sessions.delete(sessions.keys().next().value);
  const session = { cart: {}, coupon: '', user: null, orders: [], flash: null };
  sessions.set(id, session);
  const secure = req.headers['x-forwarded-proto'] === 'https' ? '; Secure' : '';
  res.setHeader('Set-Cookie', `sid=${id}; Path=/; HttpOnly; SameSite=Lax${secure}`);
  return session;
}

async function formOf(req) {
  let body = '';
  for await (const chunk of req) {
    body += chunk;
    if (body.length > 20_000) throw Object.assign(new Error('Too large'), { status: 413 });
  }
  return Object.fromEntries(new URLSearchParams(body));
}

const productCard = (p) => `<article class="card">
  <div class="icon" aria-hidden="true">${p.icon}</div>
  <h3><a href="/products/${p.id}">${p.name}</a></h3>
  <p>${p.text}</p>
  <div class="row"><strong>${money(p.price)}</strong>
  <form method="post" action="/cart/add"><input type="hidden" name="id" value="${p.id}"><button aria-label="Add ${p.name} to cart">Add to cart</button></form></div>
</article>`;

const summary = ({ subtotal, discount, total }, coupon) => `<dl class="totals">
  <dt>Subtotal</dt><dd>${money(subtotal)}</dd>
  ${discount ? `<dt>Discount (${esc(coupon)})</dt><dd>-${money(discount)}</dd>` : ''}
  <dt>Total</dt><dd><strong>${money(total)}</strong></dd></dl>`;

const views = {
  home({ url }) {
    const q = url.searchParams.get('q') || '';
    const found = search(q);
    return ['Shop', `<section class="hero"><h1>Good gear for slow weekends</h1><p>Six simple things that last. Free delivery on every order.</p></section>
      <form class="search" method="get" action="/" role="search"><label for="q">Search products</label><input id="q" name="q" type="search" value="${esc(q)}"><button>Search</button></form>
      ${found.length ? `<div class="grid">${found.map(productCard).join('')}</div>` : `<p>No products match “${esc(q)}”. <a href="/">Show all</a></p>`}`];
  },
  product(p) {
    return [p.name, `<p><a href="/">← All products</a></p><div class="detail">${productCard(p)}</div>`];
  },
  cart({ session }) {
    const items = Object.entries(session.cart);
    if (!items.length) return ['Your cart', '<h1>Your cart</h1><p>Your cart is empty. <a href="/">Browse products</a></p>'];
    const rows = items.map(([id, qty]) => {
      const p = findProduct(id);
      return `<tr><td>${p.name}</td><td><form method="post" action="/cart/update"><input type="hidden" name="id" value="${id}">
        <input class="qty" type="number" name="qty" min="1" max="20" value="${qty}" aria-label="Quantity of ${p.name}"><button class="quiet">Update</button></form></td>
        <td>${money(p.price * qty)}</td>
        <td><form method="post" action="/cart/remove"><input type="hidden" name="id" value="${id}"><button class="quiet" aria-label="Remove ${p.name}">Remove</button></form></td></tr>`;
    });
    return ['Your cart', `<h1>Your cart</h1><div class="scroll"><table><thead><tr><th>Product</th><th>Quantity</th><th>Price</th><th><span class="sr">Actions</span></th></tr></thead><tbody>${rows.join('')}</tbody></table></div>
      <form class="search" method="post" action="/cart/coupon"><label for="code">Coupon code</label><input id="code" name="code" value="${esc(session.coupon)}"><button>Apply</button></form>
      ${summary(totals(session.cart, session.coupon), session.coupon)}<p><a class="button" href="/checkout">Go to checkout</a></p>`];
  },
  checkout({ session }, values = {}, errors = {}) {
    return ['Checkout', `<h1>Checkout</h1><p>This is a demo shop. No payment is taken and nothing is sent.</p>
      ${summary(totals(session.cart, session.coupon), session.coupon)}
      <form class="stack" method="post" action="/checkout" novalidate>
      ${field('name', 'Full name', values, errors)}${field('email', 'Email', values, errors, 'type="email"')}${field('address', 'Delivery address', values, errors)}${field('note', 'Order note (optional, up to 200 characters)', values, errors)}
      <button>Place order</button></form>`];
  },
  order(order) {
    return [`Order ${order.id}`, `<h1>Order ${order.id}</h1><p>Thank you, ${esc(order.name)}. Your order is placed.</p>
      <ul>${order.items.map((i) => `<li>${i.qty} × ${i.name}</li>`).join('')}</ul>
      ${summary(order, order.coupon)}<p>Delivering to: ${esc(order.address)}</p>${order.note ? `<p>Order note: ${esc(order.note)}</p>` : ''}<p><a href="/">Keep shopping</a></p>`];
  },
  login(values = {}, errors = {}) {
    return ['Sign in', `<h1>Sign in</h1><form class="stack" method="post" action="/login" novalidate>
      ${field('email', 'Email', values, errors, 'type="email" autocomplete="username"')}${field('password', 'Password', {}, errors, 'type="password" autocomplete="current-password"')}
      <button>Sign in</button></form>`];
  },
  account({ session }) {
    const orders = session.orders.map((o) => `<tr><td><a href="/orders/${o.id}">${o.id}</a></td><td>${o.items.reduce((n, i) => n + i.qty, 0)}</td><td>${money(o.total)}</td></tr>`);
    return ['Your account', `<h1>Your account</h1><p>Signed in as ${esc(session.user.name)}.</p><h2>Orders</h2>
      ${orders.length ? `<table><thead><tr><th>Order</th><th>Items</th><th>Total</th></tr></thead><tbody>${orders.join('')}</tbody></table>` : '<p>No orders yet.</p>'}
      <form method="post" action="/logout"><button class="quiet">Sign out</button></form>`];
  },
  contact(values = {}, errors = {}) {
    return ['Contact', `<h1>Contact us</h1><p>This is a demo. Messages are checked, then thrown away.</p><form class="stack" method="post" action="/contact" novalidate>
      ${field('email', 'Your email', values, errors, 'type="email"')}${field('message', 'Message', values, errors)}<button>Send message</button></form>`];
  },
};

function required(form, names) {
  const errors = {};
  for (const [name, label] of Object.entries(names)) if (!form[name]?.trim()) errors[name] = `${label} is required`;
  if ('email' in names && !errors.email && !isEmail(form.email.trim())) errors.email = 'Enter a valid email address';
  return errors;
}
const failed = (errors) => Object.keys(errors).length > 0;

async function handle(req, res) {
  const url = new URL(req.url, 'http://localhost');
  const path = url.pathname;
  if (path === '/version') {
    res.writeHead(200, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
    return res.end(JSON.stringify({ commit: COMMIT }));
  }
  if (path === '/favicon.ico') return res.writeHead(204).end();

  const session = sessionOf(req, res);
  const ctx = { session, url };
  const show = ([title, body], status = 200) => {
    const html = page({ title, body, session, flash: session.flash });
    session.flash = null;
    res.writeHead(status, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' });
    res.end(html);
  };
  const go = (to, message, kind = 'ok') => {
    if (message) session.flash = { message, kind };
    res.writeHead(303, { Location: to }).end();
  };
  const notFound = () => show(['Not found', '<h1>Page not found</h1><p><a href="/">Back to the shop</a></p>'], 404);

  if (req.method === 'GET') {
    if (path === '/') return show(views.home(ctx));
    if (path === '/cart') return show(views.cart(ctx));
    if (path === '/checkout') return Object.keys(session.cart).length ? show(views.checkout(ctx)) : go('/cart');
    if (path === '/login') return session.user ? go('/account') : show(views.login());
    if (path === '/account') return session.user ? show(views.account(ctx)) : go('/login', 'Sign in to see your account', 'error');
    if (path === '/contact') return show(views.contact());
    const product = path.startsWith('/products/') && findProduct(path.slice(10));
    if (product) return show(views.product(product));
    const order = path.startsWith('/orders/') && session.orders.find((o) => o.id === path.slice(8));
    if (order) return show(views.order(order));
    return notFound();
  }
  if (req.method !== 'POST') return res.writeHead(405).end();

  const form = await formOf(req);
  if (path === '/cart/add') {
    const p = findProduct(form.id);
    if (!p) return notFound();
    setQuantity(session.cart, p.id, (session.cart[p.id] || 0) + 1);
    return go('/cart', `${p.name} added to your cart`);
  }
  if (path === '/cart/update') {
    const qty = Number(form.qty);
    if (!session.cart[form.id]) return go('/cart');
    if (!Number.isInteger(qty) || qty < 1 || qty > 20) return go('/cart', 'Quantity must be from 1 to 20', 'error');
    setQuantity(session.cart, form.id, qty);
    return go('/cart', 'Cart updated');
  }
  if (path === '/cart/remove') {
    setQuantity(session.cart, form.id, 0);
    return go('/cart', 'Item removed');
  }
  if (path === '/cart/coupon') {
    const code = (form.code || '').trim().toUpperCase();
    if (!Object.hasOwn(COUPONS, code)) {
      session.coupon = '';
      return go('/cart', 'That coupon is not valid', 'error');
    }
    session.coupon = code;
    return go('/cart', `Coupon ${code} applied`);
  }
  if (path === '/checkout') {
    if (!Object.keys(session.cart).length) return go('/cart');
    const errors = required(form, { name: 'Full name', email: 'Email', address: 'Delivery address' });
    if (failed(errors)) return show(views.checkout(ctx, form, errors), 422);
    const order = {
      id: `P${1001 + session.orders.length}`,
      name: form.name.trim(),
      address: form.address.trim(),
      note: (form.note || '').trim(),
      items: Object.entries(session.cart).map(([id, qty]) => ({ name: findProduct(id).name, qty })),
      coupon: session.coupon,
      ...totals(session.cart, session.coupon),
    };
    session.orders.push(order);
    session.cart = {};
    session.coupon = '';
    return go(`/orders/${order.id}`);
  }
  if (path === '/login') {
    const errors = required(form, { email: 'Email', password: 'Password' });
    if (!failed(errors) && (form.email.trim().toLowerCase() !== DEMO.email || form.password !== DEMO.password)) errors.password = 'Wrong email or password';
    if (failed(errors)) return show(views.login(form, errors), 422);
    session.user = { name: DEMO.name };
    return go('/account', 'You are signed in');
  }
  if (path === '/logout') {
    session.user = null;
    return go('/', 'You are signed out');
  }
  if (path === '/contact') {
    const errors = required(form, { email: 'Email', message: 'Message' });
    if (failed(errors)) return show(views.contact(form, errors), 422);
    return go('/contact', 'Thanks, your message was received');
  }
  return notFound();
}

http
  .createServer((req, res) => {
    handle(req, res).catch((error) => {
      console.error(error);
      if (!res.headersSent) res.writeHead(error.status || 500, { 'Content-Type': 'text/plain' });
      res.end('Something went wrong');
    });
  })
  .listen(PORT, () => console.log(`Pinecone Supply on port ${PORT} (${COMMIT})`));
