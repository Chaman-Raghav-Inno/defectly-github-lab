// Shop rules. Money is in cents.
const PRODUCTS = [
  { id: 'lantern', name: 'Camp Lantern', price: 3200, icon: '🏮', text: 'Warm light for 40 hours on one charge.' },
  { id: 'mug', name: 'Enamel Mug', price: 1400, icon: '☕', text: 'Holds 350 ml. Safe on an open fire.' },
  { id: 'blanket', name: 'Wool Blanket', price: 6800, icon: '🧶', text: 'Soft recycled wool, 130 x 180 cm.' },
  { id: 'compass', name: 'Pocket Compass', price: 2500, icon: '🧭', text: 'Brass case with a glow-in-the-dark dial.' },
  { id: 'rope', name: 'Utility Rope', price: 1800, icon: '🪢', text: '15 metres, holds up to 200 kg.' },
  { id: 'flask', name: 'Steel Flask', price: 2900, icon: '🍶', text: 'Keeps drinks hot for 12 hours.' },
];

const findProduct = (id) => PRODUCTS.find((p) => p.id === id);

const search = (query) => {
  const q = query.trim().toLowerCase();
  return PRODUCTS.filter((p) => `${p.name} ${p.text}`.toLowerCase().includes(q));
};

const COUPONS = { SPRING10: 10 };

function totals(cart, coupon) {
  const subtotal = Object.entries(cart).reduce((sum, [id, qty]) => sum + findProduct(id).price * qty, 0);
  const percent = COUPONS[coupon] ?? 0;
  const discount = Math.round((subtotal * percent) / 100);
  return { subtotal, discount, total: subtotal - discount };
}

function setQuantity(cart, id, qty) {
  if (qty <= 0) delete cart[id];
  else cart[id] = Math.min(qty, 20);
}

const isEmail = (value) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);

module.exports = { PRODUCTS, COUPONS, findProduct, search, totals, setQuantity, isEmail };
