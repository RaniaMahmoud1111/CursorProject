/**
 * FreshMart — Vanilla JS SPA (no frameworks)
 * - SPA navigation (Home / Products / Cart)
 * - Product grid rendering (SVG thumbnails)
 * - Cart CRUD (add/remove/update qty/clear)
 * - Totals + localStorage persistence
 */

'use strict';

// =========================
// Data
// =========================

const STORAGE_KEY = 'freshmart_cart_v1';

/**
 * Products are stored as an array of objects.
 * Image is an inline SVG string to avoid external dependencies.
 */
const PRODUCTS = [
  {
    id: 1,
    name: 'Organic Apples',
    price: 3.49,
    description: 'Crisp, sweet apples — perfect for snacks and pies.',
    imageSvg: svgFruit('#ef4444', '#fca5a5'),
  },
  {
    id: 2,
    name: 'Bananas',
    price: 1.79,
    description: 'Naturally sweet, potassium-rich bananas.',
    imageSvg: svgBanana('#f59e0b', '#fde68a'),
  },
  {
    id: 3,
    name: 'Cherry Tomatoes',
    price: 2.49,
    description: 'Juicy, vine-ripened tomatoes for salads and sauces.',
    imageSvg: svgTomato('#dc2626', '#fecaca'),
  },
  {
    id: 4,
    name: 'Broccoli',
    price: 2.19,
    description: 'Fresh green florets — steam, roast, or stir-fry.',
    imageSvg: svgBroccoli('#16a34a', '#86efac'),
  },
  {
    id: 5,
    name: 'Whole Milk (1L)',
    price: 2.89,
    description: 'Creamy, fresh whole milk — great for coffee and cereal.',
    imageSvg: svgBottle('#60a5fa', '#bfdbfe'),
  },
  {
    id: 6,
    name: 'Sourdough Bread',
    price: 4.99,
    description: 'Crusty loaf with a soft, tangy crumb.',
    imageSvg: svgBread('#b45309', '#fed7aa'),
  },
  {
    id: 7,
    name: 'Cheddar Cheese',
    price: 5.49,
    description: 'Rich, sharp cheddar — perfect for sandwiches.',
    imageSvg: svgCheese('#fbbf24', '#fde68a'),
  },
  {
    id: 8,
    name: 'Greek Yogurt',
    price: 3.29,
    description: 'Thick, high-protein yogurt — plain and versatile.',
    imageSvg: svgJar('#a78bfa', '#ddd6fe'),
  },
  {
    id: 9,
    name: 'Orange Juice (2L)',
    price: 4.19,
    description: 'Bright and refreshing — no pulp, just taste.',
    imageSvg: svgOrange('#fb923c', '#fed7aa'),
  },
];

// Cart state: [{ id, qty }]
/** @type {{id:number, qty:number}[]} */
let cart = [];

// =========================
// DOM
// =========================

const els = {
  navLinks: /** @type {NodeListOf<HTMLAnchorElement>} */ (document.querySelectorAll('.nav__link')),
  navButtons: /** @type {NodeListOf<HTMLElement>} */ (document.querySelectorAll('[data-nav]')),
  sections: /** @type {NodeListOf<HTMLElement>} */ (document.querySelectorAll('.section')),

  productsGrid: /** @type {HTMLElement} */ (document.getElementById('productsGrid')),
  searchInput: /** @type {HTMLInputElement} */ (document.getElementById('searchInput')),

  cartCount: /** @type {HTMLElement} */ (document.getElementById('cartCount')),
  cartSubtitle: /** @type {HTMLElement} */ (document.getElementById('cartSubtitle')),
  cartItems: /** @type {HTMLElement} */ (document.getElementById('cartItems')),
  emptyCart: /** @type {HTMLElement} */ (document.getElementById('emptyCart')),

  totalItems: /** @type {HTMLElement} */ (document.getElementById('totalItems')),
  subtotalPrice: /** @type {HTMLElement} */ (document.getElementById('subtotalPrice')),
  totalPrice: /** @type {HTMLElement} */ (document.getElementById('totalPrice')),

  checkoutBtn: /** @type {HTMLButtonElement} */ (document.getElementById('checkoutBtn')),
  clearCartBtn: /** @type {HTMLButtonElement} */ (document.getElementById('clearCartBtn')),

  toast: /** @type {HTMLElement} */ (document.getElementById('toast')),
};

// =========================
// LocalStorage
// =========================

function saveCart() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(cart));
  } catch {
    // If storage is unavailable (private mode, blocked), keep app functional.
  }
}

function loadCart() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return;
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return;

    cart = parsed
      .filter(it => it && typeof it.id === 'number' && typeof it.qty === 'number' && it.qty > 0)
      .filter(it => PRODUCTS.some(p => p.id === it.id))
      .map(it => ({ id: it.id, qty: Math.floor(it.qty) }));
  } catch {
    cart = [];
  }
}

// =========================
// SPA Navigation
// =========================

/**
 * @param {'home'|'products'|'cart'} sectionId
 */
function showSection(sectionId) {
  els.sections.forEach(s => s.classList.toggle('is-active', s.id === sectionId));
  els.navLinks.forEach(a => a.classList.toggle('is-active', a.dataset.nav === sectionId));
  window.scrollTo({ top: 0, behavior: 'smooth' });

  if (sectionId === 'products') renderProducts();
  if (sectionId === 'cart') renderCart();
}

// =========================
// Cart operations
// =========================

function addToCart(productId) {
  const existing = cart.find(i => i.id === productId);
  if (existing) existing.qty += 1;
  else cart.push({ id: productId, qty: 1 });

  saveCart();
  updateCartBadge(true);
  renderCartIfVisible();

  const p = PRODUCTS.find(x => x.id === productId);
  if (p) showToast(`Added ${p.name} to cart`);
  updateAddButtonState(productId);
}

function removeFromCart(productId) {
  cart = cart.filter(i => i.id !== productId);
  saveCart();
  updateCartBadge();
  renderCartIfVisible();
  updateAddButtonState(productId);
}

function updateQuantity(productId, newQty) {
  if (newQty <= 0) {
    removeFromCart(productId);
    return;
  }

  const item = cart.find(i => i.id === productId);
  if (!item) return;
  item.qty = newQty;

  saveCart();
  updateCartBadge();
  renderCartIfVisible();
}

function clearCart() {
  if (cart.length === 0) return;
  if (!confirm('Clear all items from your cart?')) return;
  cart = [];
  saveCart();
  updateCartBadge();
  renderCartIfVisible();
  renderProducts(); // refresh button states if user goes back
  showToast('Cart cleared');
}

function calculateSubtotal() {
  return cart.reduce((sum, it) => {
    const p = PRODUCTS.find(x => x.id === it.id);
    return sum + (p ? p.price * it.qty : 0);
  }, 0);
}

function getTotalItems() {
  return cart.reduce((sum, it) => sum + it.qty, 0);
}

// =========================
// Rendering
// =========================

function renderProducts() {
  const query = (els.searchInput?.value || '').trim().toLowerCase();
  const filtered = PRODUCTS.filter(p => {
    if (!query) return true;
    return (
      p.name.toLowerCase().includes(query) ||
      p.description.toLowerCase().includes(query)
    );
  });

  els.productsGrid.innerHTML = '';

  if (filtered.length === 0) {
    els.productsGrid.innerHTML = `
      <div class="cartPanel" style="padding:1.4rem; text-align:center;">
        <p style="margin:0; color:rgba(233,238,252,.72); font-weight:800;">No products found.</p>
        <p style="margin:.35rem 0 0; color:rgba(233,238,252,.5);">Try a different search.</p>
      </div>
    `;
    return;
  }

  filtered.forEach(p => {
    const inCart = cart.some(i => i.id === p.id);
    const card = document.createElement('article');
    card.className = 'productCard';
    card.innerHTML = `
      <div class="productThumb" aria-hidden="true">${p.imageSvg}</div>
      <div class="productBody">
        <h3 class="productName">${escapeHtml(p.name)}</h3>
        <p class="productDesc">${escapeHtml(p.description)}</p>
        <div class="productRow">
          <span class="price">$${p.price.toFixed(2)}</span>
          <button
            class="addBtn ${inCart ? 'is-inCart' : ''}"
            type="button"
            data-add="${p.id}"
            aria-label="${inCart ? 'Add another' : 'Add to cart'}"
          >
            ${inCart ? 'In cart +1' : 'Add to cart'}
          </button>
        </div>
      </div>
    `;

    const btn = /** @type {HTMLButtonElement} */ (card.querySelector('[data-add]'));
    btn.addEventListener('click', () => addToCart(p.id));

    els.productsGrid.appendChild(card);
  });
}

function renderCartIfVisible() {
  const cartSection = document.getElementById('cart');
  if (cartSection && cartSection.classList.contains('is-active')) renderCart();
}

function renderCart() {
  const subtotal = calculateSubtotal();
  const totalItems = getTotalItems();

  els.totalItems.textContent = String(totalItems);
  els.subtotalPrice.textContent = `$${subtotal.toFixed(2)}`;
  els.totalPrice.textContent = `$${subtotal.toFixed(2)}`;

  if (cart.length === 0) {
    els.emptyCart.hidden = false;
    els.cartItems.innerHTML = '';
    els.cartSubtitle.textContent = 'Add items from Products to get started';
    return;
  }

  els.emptyCart.hidden = true;
  els.cartSubtitle.textContent = `${cart.length} product${cart.length === 1 ? '' : 's'} in your cart`;

  els.cartItems.innerHTML = '';

  cart.forEach(it => {
    const p = PRODUCTS.find(x => x.id === it.id);
    if (!p) return;

    const lineTotal = p.price * it.qty;
    const row = document.createElement('div');
    row.className = 'cartItem';
    row.innerHTML = `
      <div class="cartThumb" aria-hidden="true">${p.imageSvg}</div>

      <div class="cartMeta">
        <p class="cartName" title="${escapeHtml(p.name)}">${escapeHtml(p.name)}</p>
        <p class="cartEach">$${p.price.toFixed(2)} each</p>
      </div>

      <div class="qty" aria-label="Quantity controls">
        <button class="qtyBtn" type="button" data-dec="${p.id}" aria-label="Decrease quantity">−</button>
        <span class="qtyValue" aria-live="polite">${it.qty}</span>
        <button class="qtyBtn" type="button" data-inc="${p.id}" aria-label="Increase quantity">+</button>
      </div>

      <div class="lineTotal" aria-label="Line total">$${lineTotal.toFixed(2)}</div>

      <button class="removeBtn" type="button" data-remove="${p.id}" aria-label="Remove item">
        <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path d="M4 7h16" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
          <path d="M9 7V5h6v2" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
          <path d="M7 7l1 14h8l1-14" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>
          <path d="M10 11v6M14 11v6" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
        </svg>
      </button>
    `;

    const dec = /** @type {HTMLButtonElement} */ (row.querySelector('[data-dec]'));
    const inc = /** @type {HTMLButtonElement} */ (row.querySelector('[data-inc]'));
    const rem = /** @type {HTMLButtonElement} */ (row.querySelector('[data-remove]'));

    dec.addEventListener('click', () => updateQuantity(p.id, it.qty - 1));
    inc.addEventListener('click', () => updateQuantity(p.id, it.qty + 1));
    rem.addEventListener('click', () => {
      removeFromCart(p.id);
      showToast(`Removed ${p.name}`);
    });

    els.cartItems.appendChild(row);
  });
}

function updateAddButtonState(productId) {
  const btn = /** @type {HTMLButtonElement|null} */ (document.querySelector(`[data-add="${productId}"]`));
  if (!btn) return;
  const inCart = cart.some(i => i.id === productId);
  btn.classList.toggle('is-inCart', inCart);
  btn.textContent = inCart ? 'In cart +1' : 'Add to cart';
}

function updateCartBadge(withBump = false) {
  const count = getTotalItems();
  els.cartCount.textContent = String(count);

  if (withBump) {
    els.cartCount.classList.remove('bump');
    void els.cartCount.offsetWidth; // reflow to restart animation
    els.cartCount.classList.add('bump');
  }
}

// =========================
// Checkout + toast
// =========================

function handleCheckout() {
  if (cart.length === 0) {
    alert('Your cart is empty. Add some products first!');
    return;
  }

  const subtotal = calculateSubtotal();
  alert(
    `Thanks for your order!\n\n` +
      `Total: $${subtotal.toFixed(2)}\n\n` +
      `This is a demo checkout (no backend).`
  );

  cart = [];
  saveCart();
  updateCartBadge(true);
  renderCart();
  renderProducts();
  showSection('home');
}

let toastTimer = null;
function showToast(message) {
  els.toast.textContent = message;
  els.toast.classList.add('is-visible');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => els.toast.classList.remove('is-visible'), 2200);
}

// =========================
// Event wiring
// =========================

function setupEventListeners() {
  // Navigation (links + buttons + logo + header cart button)
  els.navButtons.forEach(el => {
    el.addEventListener('click', e => {
      e.preventDefault?.();
      const section = /** @type {HTMLElement} */ (el).dataset.nav;
      if (section === 'home' || section === 'products' || section === 'cart') showSection(section);
    });
  });

  // Search
  if (els.searchInput) {
    els.searchInput.addEventListener('input', () => renderProducts());
  }

  // Checkout / clear
  els.checkoutBtn.addEventListener('click', handleCheckout);
  els.clearCartBtn.addEventListener('click', clearCart);
}

function init() {
  loadCart();
  setupEventListeners();
  updateCartBadge();
  renderProducts();
  renderCart();
  showSection('home');
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}

// =========================
// Helpers
// =========================

function escapeHtml(str) {
  return String(str)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#039;');
}

function svgBase(inner) {
  return `
    <svg viewBox="0 0 240 160" xmlns="http://www.w3.org/2000/svg" role="img" aria-hidden="true">
      <defs>
        <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stop-color="rgba(255,255,255,.55)"/>
          <stop offset="1" stop-color="rgba(255,255,255,.10)"/>
        </linearGradient>
      </defs>
      <rect x="10" y="10" width="220" height="140" rx="26" fill="url(#g)" opacity="0.16"/>
      ${inner}
    </svg>
  `.trim();
}

function svgFruit(primary, light) {
  return svgBase(`
    <circle cx="120" cy="92" r="46" fill="${primary}" opacity="0.98"/>
    <circle cx="145" cy="82" r="28" fill="${light}" opacity="0.55"/>
    <path d="M118 44c18-16 34-16 48 0" fill="none" stroke="#22c55e" stroke-width="10" stroke-linecap="round"/>
    <path d="M138 40c2-10 10-16 20-16" fill="none" stroke="#16a34a" stroke-width="8" stroke-linecap="round"/>
  `);
}

function svgBanana(primary, light) {
  return svgBase(`
    <path d="M70 98c24 36 86 46 118-4" fill="none" stroke="${primary}" stroke-width="26" stroke-linecap="round"/>
    <path d="M82 100c22 26 70 30 92-2" fill="none" stroke="${light}" stroke-width="16" stroke-linecap="round" opacity="0.75"/>
    <circle cx="66" cy="86" r="8" fill="#78350f" opacity="0.85"/>
  `);
}

function svgTomato(primary, light) {
  return svgBase(`
    <circle cx="120" cy="96" r="44" fill="${primary}" opacity="0.98"/>
    <circle cx="108" cy="84" r="18" fill="${light}" opacity="0.55"/>
    <path d="M120 52c12-14 24-14 36 0" fill="none" stroke="#22c55e" stroke-width="10" stroke-linecap="round"/>
    <path d="M100 58c10 6 20 6 30 0" fill="none" stroke="#16a34a" stroke-width="8" stroke-linecap="round"/>
  `);
}

function svgBroccoli(primary, light) {
  return svgBase(`
    <circle cx="92" cy="78" r="24" fill="${light}" opacity="0.75"/>
    <circle cx="120" cy="70" r="30" fill="${primary}" opacity="0.96"/>
    <circle cx="150" cy="80" r="22" fill="${light}" opacity="0.72"/>
    <rect x="112" y="92" width="16" height="44" rx="8" fill="#15803d"/>
    <rect x="104" y="102" width="32" height="10" rx="5" fill="#166534" opacity="0.9"/>
  `);
}

function svgBottle(primary, light) {
  return svgBase(`
    <rect x="104" y="40" width="32" height="18" rx="8" fill="${primary}" opacity="0.9"/>
    <rect x="92" y="54" width="56" height="88" rx="22" fill="${light}" opacity="0.85"/>
    <rect x="98" y="62" width="44" height="70" rx="18" fill="rgba(255,255,255,.55)" opacity="0.20"/>
    <rect x="98" y="108" width="44" height="18" rx="9" fill="${primary}" opacity="0.35"/>
  `);
}

function svgBread(primary, light) {
  return svgBase(`
    <path d="M76 78c0-18 18-32 44-32s44 14 44 32v48c0 12-10 22-22 22H98c-12 0-22-10-22-22V78Z"
      fill="${light}" opacity="0.95"/>
    <path d="M88 80c6-16 18-26 32-26s26 10 32 26" fill="none" stroke="${primary}" stroke-width="10" stroke-linecap="round" opacity="0.65"/>
    <path d="M104 96v44" stroke="${primary}" stroke-width="8" stroke-linecap="round" opacity="0.35"/>
    <path d="M136 96v44" stroke="${primary}" stroke-width="8" stroke-linecap="round" opacity="0.35"/>
  `);
}

function svgCheese(primary, light) {
  return svgBase(`
    <path d="M70 118 164 66c10-6 22 2 22 14v52c0 10-8 18-18 18H86c-10 0-18-8-18-18v-14Z"
      fill="${primary}" opacity="0.95"/>
    <path d="M76 114 168 64" stroke="${light}" stroke-width="10" stroke-linecap="round" opacity="0.45"/>
    <circle cx="116" cy="112" r="8" fill="rgba(0,0,0,.14)"/>
    <circle cx="142" cy="98" r="6" fill="rgba(0,0,0,.14)"/>
    <circle cx="92" cy="122" r="6" fill="rgba(0,0,0,.14)"/>
  `);
}

function svgJar(primary, light) {
  return svgBase(`
    <rect x="92" y="44" width="56" height="20" rx="10" fill="${primary}" opacity="0.9"/>
    <rect x="78" y="60" width="84" height="86" rx="26" fill="${light}" opacity="0.92"/>
    <rect x="86" y="78" width="68" height="40" rx="20" fill="${primary}" opacity="0.18"/>
    <circle cx="110" cy="98" r="10" fill="${primary}" opacity="0.26"/>
    <circle cx="132" cy="98" r="10" fill="${primary}" opacity="0.26"/>
  `);
}

function svgOrange(primary, light) {
  return svgBase(`
    <circle cx="120" cy="92" r="46" fill="${primary}" opacity="0.98"/>
    <circle cx="138" cy="78" r="26" fill="${light}" opacity="0.55"/>
    <path d="M108 50c10-10 22-10 32 0" fill="none" stroke="#22c55e" stroke-width="10" stroke-linecap="round"/>
    <path d="M128 48c2-8 8-12 16-12" fill="none" stroke="#16a34a" stroke-width="8" stroke-linecap="round"/>
    <path d="M102 92c14 12 22 12 36 0" fill="none" stroke="rgba(255,255,255,.35)" stroke-width="7" stroke-linecap="round"/>
  `);
}

