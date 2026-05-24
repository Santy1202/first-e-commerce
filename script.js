// Кошик
let cart = JSON.parse(localStorage.getItem('nexus_cart') || '[]');

function saveCart() {
  localStorage.setItem('nexus_cart', JSON.stringify(cart));
}

function cartTotal() {
  return cart.reduce((sum, item) => sum + item.price * item.qty, 0);
}

function cartCount() {
  return cart.reduce((sum, item) => sum + item.qty, 0);
}
 
/** Render star string from rating number */
function stars(rating) {
  const full = Math.floor(rating);
  const half = rating % 1 >= 0.5;
  let s = '★'.repeat(full);
  if (half) s += '½';
  return s;
}

/** Build HTML for a single product card */
function productCardHTML(p) {
  const inCart = cart.some(c => c.id === p.id);
  return `
    <div class="product-card" data-id="${p.id}">
      <div class="product-card-img">
        <div class="product-card-badges">
          ${p.badge ? `<span class="badge badge--${p.badge}">${p.badge.toUpperCase()}</span>` : ''}
        </div>
        <button class="product-wishlist" title="Wishlist" onclick="event.stopPropagation(); wishlist(${p.id})">♡</button>
        <span style="font-size:4.5rem;position:relative;z-index:1">${p.emoji}</span>
      </div>
      <div class="product-card-body">
        <div class="product-brand">${p.brand}</div>
        <div class="product-name">${p.name}</div>
        <div class="product-rating">
          <span class="stars" title="${p.rating}">${stars(p.rating)}</span>
          <span class="rating-count">(${p.reviews.toLocaleString()})</span>
        </div>
        <div class="product-pricing">
          <span class="product-price">$${p.price.toLocaleString()}</span>
          ${p.oldPrice ? `<span class="product-old-price">$${p.oldPrice.toLocaleString()}</span>` : ''}
          ${p.discount ? `<span class="product-discount">-${p.discount}%</span>` : ''}
        </div>
        <button class="btn-add-cart ${inCart ? 'added' : ''}" onclick="event.stopPropagation(); addToCart(${p.id})">
          ${inCart
            ? `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><polyline points="20,6 9,17 4,12"/></svg> Added`
            : `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"/><line x1="3" y1="6" x2="21" y2="6"/><path d="M16 10a4 4 0 0 1-8 0"/></svg> Add to Cart`
          }
        </button>
      </div>
    </div>
  `;
}

/* =============================================
   HOME PAGE RENDERS
============================================= */

function renderCategories() {
  const grid = document.getElementById('home-categories');
  grid.innerHTML = CATEGORIES.map(c => `
    <div class="category-card" onclick="filterCatalogByCategory('${c.name}')">
      <div class="category-icon">${c.icon}</div>
      <div class="category-name">${c.name}</div>
      <div class="category-count">${c.count} items</div>
    </div>
  `).join('');
}

function renderHomeProducts() {
  const sortVal = document.getElementById('home-sort').value;
  let products = [...PRODUCTS].slice(0, 12); // show first 12 on home

  if (sortVal === 'popular')    products.sort((a,b) => b.popular - a.popular);
  if (sortVal === 'price-asc')  products.sort((a,b) => a.price - b.price);
  if (sortVal === 'price-desc') products.sort((a,b) => b.price - a.price);

  document.getElementById('home-products-grid').innerHTML = products.map(productCardHTML).join('');
}

/* =============================================
   CATALOG PAGE
============================================= */

let activeCategoryFilter = 'All';

function buildCategoryFilters() {
  const opts = document.getElementById('category-filter-options');
  const cats = [...new Set(PRODUCTS.map(p => p.category))];
  opts.innerHTML = cats.map(c => `
    <label class="filter-option">
      <input type="checkbox" value="${c}" onchange="applyFilters()" class="cat-checkbox" />
      <label>${c} (${PRODUCTS.filter(p=>p.category===c).length})</label>
    </label>
  `).join('');
}

function applyFilters() {
  const checkedCats = [...document.querySelectorAll('.cat-checkbox:checked')].map(cb => cb.value);
  const minPrice = parseFloat(document.getElementById('price-min').value) || 0;
  const maxPrice = parseFloat(document.getElementById('price-max').value) || Infinity;
  const minRating = parseFloat(document.querySelector('input[name="rating"]:checked')?.value || 0);
  const search = document.getElementById('catalog-search-input').value.toLowerCase().trim();
  const sort   = document.getElementById('catalog-sort').value;

  let results = PRODUCTS.filter(p => {
    if (checkedCats.length && !checkedCats.includes(p.category)) return false;
    if (p.price < minPrice || p.price > maxPrice) return false;
    if (p.rating < minRating) return false;
    if (search && !p.name.toLowerCase().includes(search) && !p.brand.toLowerCase().includes(search)) return false;
    return true;
  });

  if (sort === 'popular')    results.sort((a,b) => b.popular - a.popular);
  if (sort === 'price-asc')  results.sort((a,b) => a.price - b.price);
  if (sort === 'price-desc') results.sort((a,b) => b.price - a.price);
  if (sort === 'rating')     results.sort((a,b) => b.rating - a.rating);

  document.getElementById('catalog-count').textContent = `${results.length} products found`;
  document.getElementById('catalog-products-grid').innerHTML =
    results.length ? results.map(productCardHTML).join('') : `<p style="color:var(--text-3);padding:40px 0;grid-column:1/-1;text-align:center">No products match your filters.</p>`;
}

function resetFilters() {
  document.querySelectorAll('.cat-checkbox').forEach(cb => cb.checked = false);
  document.getElementById('price-min').value = '';
  document.getElementById('price-max').value = '';
  document.querySelector('input[name="rating"][value="0"]').checked = true;
  document.getElementById('catalog-search-input').value = '';
  applyFilters();
}

/* Navigate to catalog with a category pre-selected */
function filterCatalogByCategory(cat) {
  showPage('catalog');
  // tick the right checkbox
  setTimeout(() => {
    document.querySelectorAll('.cat-checkbox').forEach(cb => {
      cb.checked = (cat !== 'All' && cb.value === cat);
    });
    applyFilters();
  }, 50);
}

/* =============================================
   CART LOGIC
============================================= */

function addToCart(id) {
  const product = PRODUCTS.find(p => p.id === id);
  if (!product) return;
  const existing = cart.find(c => c.id === id);
  if (existing) {
    existing.qty++;
  } else {
    cart.push({ id, name: product.name, emoji: product.emoji, price: product.price, qty: 1 });
  }
  saveCart();
  updateCartUI();
  showToast(`✓ ${product.name.split(' ').slice(0,3).join(' ')} added to cart`, 'success');
  // Refresh card states
  refreshProductButtons();
  // Bump badge
  const count = document.getElementById('cart-count');
  count.classList.remove('bump');
  void count.offsetWidth;
  count.classList.add('bump');
}

function addProductById(id) { addToCart(id); }

function removeFromCart(id) {
  cart = cart.filter(c => c.id !== id);
  saveCart();
  updateCartUI();
  refreshProductButtons();
}

function changeQty(id, delta) {
  const item = cart.find(c => c.id === id);
  if (!item) return;
  item.qty += delta;
  if (item.qty <= 0) removeFromCart(id);
  else { saveCart(); updateCartUI(); }
}

function updateCartUI() {
  // Count badge
  const count = cartCount();
  document.getElementById('cart-count').textContent = count;

  // Items list
  const list = document.getElementById('cart-items-list');
  if (cart.length === 0) {
    list.innerHTML = `
      <div class="cart-empty">
        <div class="cart-empty-icon">🛒</div>
        <p>Your cart is empty.<br/>Add some amazing products!</p>
        <button class="btn-ghost" style="margin-top:8px" onclick="toggleCart(); showPage('catalog')">Browse Catalog →</button>
      </div>`;
    document.getElementById('cart-footer').innerHTML = '';
    return;
  }

  list.innerHTML = cart.map(item => `
    <div class="cart-item" id="cart-item-${item.id}">
      <div class="cart-item-img">${item.emoji}</div>
      <div class="cart-item-info">
        <div class="cart-item-name">${item.name}</div>
        <div class="cart-item-price">$${(item.price * item.qty).toLocaleString()}</div>
        <div class="cart-item-controls">
          <button class="qty-btn" onclick="changeQty(${item.id}, -1)">−</button>
          <span class="qty-val">${item.qty}</span>
          <button class="qty-btn" onclick="changeQty(${item.id}, +1)">+</button>
        </div>
      </div>
      <button class="cart-item-remove" onclick="removeFromCart(${item.id})" title="Remove">✕</button>
    </div>
  `).join('');

  // Footer summary
  const subtotal = cartTotal();
  const shipping = subtotal > 99 ? 0 : 9.99;
  const total = subtotal + shipping;
  document.getElementById('cart-footer').innerHTML = `
    <div class="cart-summary">
      <div class="cart-row"><span>Subtotal</span><span>$${subtotal.toLocaleString(undefined,{minimumFractionDigits:2,maximumFractionDigits:2})}</span></div>
      <div class="cart-row"><span>Shipping</span><span>${shipping === 0 ? '<span style="color:var(--success)">FREE</span>' : '$' + shipping.toFixed(2)}</span></div>
      <div class="cart-row total"><span>Total</span><span>$${total.toLocaleString(undefined,{minimumFractionDigits:2,maximumFractionDigits:2})}</span></div>
    </div>
    <button class="btn-primary" style="width:100%;justify-content:center;padding:14px" onclick="openOrderModal()">
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="9,11 12,14 22,4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/></svg>
      Place Order (${count} items)
    </button>
  `;
}

function refreshProductButtons() {
  // Update all "Add to cart" buttons in the visible grid
  document.querySelectorAll('.product-card').forEach(card => {
    const id = parseInt(card.dataset.id);
    const btn = card.querySelector('.btn-add-cart');
    if (!btn) return;
    const inCart = cart.some(c => c.id === id);
    btn.className = 'btn-add-cart' + (inCart ? ' added' : '');
    btn.innerHTML = inCart
      ? `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><polyline points="20,6 9,17 4,12"/></svg> Added`
      : `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"/><line x1="3" y1="6" x2="21" y2="6"/><path d="M16 10a4 4 0 0 1-8 0"/></svg> Add to Cart`;
  });
}

function toggleCart() {
  const sidebar = document.getElementById('cart-sidebar');
  const overlay = document.getElementById('cart-overlay');
  sidebar.classList.toggle('open');
  overlay.classList.toggle('open');
}

/* =============================================
   ORDER MODAL
============================================= */
function openOrderModal() {
  if (cart.length === 0) { showToast('Your cart is empty!'); return; }
  toggleCart();
  document.getElementById('order-modal').classList.add('open');
}
function closeOrderModal() {
  document.getElementById('order-modal').classList.remove('open');
}
function submitOrder() {
  const name = document.getElementById('order-name').value.trim();
  const phone = document.getElementById('order-phone').value.trim();
  if (!name || !phone) { showToast('Please fill in your name and phone number.'); return; }
  closeOrderModal();
  // Clear cart
  cart = [];
  saveCart();
  updateCartUI();
  refreshProductButtons();
  document.getElementById('success-modal').classList.add('open');
}
function closeSuccessModal() {
  document.getElementById('success-modal').classList.remove('open');
}

/* =============================================
   TOAST
============================================= */
function showToast(msg, type = '') {
  const container = document.getElementById('toast-container');
  const toast = document.createElement('div');
  toast.className = 'toast' + (type ? ' ' + type : '');
  toast.textContent = msg;
  container.appendChild(toast);
  setTimeout(() => toast.remove(), 2600);
}

/* =============================================
   SPA NAVIGATION
============================================= */
function showPage(name) {
  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  document.getElementById('page-' + name).classList.add('active');
  window.scrollTo(0,0);
  if (name === 'catalog') { applyFilters(); }
  if (name === 'home') { renderHomeProducts(); }
}

function setActive(el) {
  document.querySelectorAll('.nav-links a').forEach(a => a.classList.remove('active'));
  el.classList.add('active');
}

/* =============================================
   MOBILE NAV
============================================= */
function toggleMobileNav() {
  document.getElementById('mobile-nav').classList.toggle('open');
}
function closeMobileNav() {
  document.getElementById('mobile-nav').classList.remove('open');
}

/* =============================================
   SEARCH FROM NAVBAR
============================================= */
function handleNavSearch(val) {
  if (val.trim()) {
    showPage('catalog');
    document.getElementById('catalog-search-input').value = val;
    applyFilters();
  }
}

/* =============================================
   SCROLL HELPERS
============================================= */
function scrollToDeals() {
  showPage('home');
  setTimeout(() => {
    document.getElementById('deals-section')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, 80);
}
function scrollToSection(id) {
  showPage('home');
  setTimeout(() => {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, 80);
}

/* =============================================
   WISHLIST (simple feedback toast)
============================================= */
function wishlist(id) {
  const p = PRODUCTS.find(x => x.id === id);
  showToast(`♥ ${p?.name.split(' ').slice(0,3).join(' ')} saved to wishlist`);
}

// COUNTDOWN TIMER
(function startTimer() {
  // Set end time 8h 34m 12s from now, stored in session
  if (!sessionStorage.getItem('nexus_timer_end')) {
    sessionStorage.setItem('nexus_timer_end', Date.now() + (8*3600 + 34*60 + 12)*1000);
  }
  function tick() {
    const remaining = Math.max(0, sessionStorage.getItem('nexus_timer_end') - Date.now());
    const h = Math.floor(remaining / 3600000);
    const m = Math.floor((remaining % 3600000) / 60000);
    const s = Math.floor((remaining % 60000) / 1000);
    const pad = n => String(n).padStart(2,'0');
    const th = document.getElementById('timer-h');
    const tm = document.getElementById('timer-m');
    const ts = document.getElementById('timer-s');
    if (th) th.textContent = pad(h);
    if (tm) tm.textContent = pad(m);
    if (ts) ts.textContent = pad(s);
  }
  tick();
  setInterval(tick, 1000);
})();

// HERO CAROUSEL — rotate featured product
(function heroCarousel() {
  const featured = [
    { emoji:'📱', name:'iPhone 16 Pro Max', price:'$1,199', old:'$1,399' },
    { emoji:'💻', name:'MacBook Pro M4',    price:'$2,499', old:'$2,999' },
    { emoji:'🎧', name:'Sony WH-1000XM6',  price:'$349',   old:'$499'   },
    { emoji:'🎮', name:'PlayStation 5 Pro', price:'$699',   old:'$799'   },
  ];
  let idx = 0;
  setInterval(() => {
    idx = (idx + 1) % featured.length;
    const f = featured[idx];
    const el = document.getElementById('hero-emoji');
    const nm = document.getElementById('hero-product-name');
    const pr = document.getElementById('hero-price');
    const op = document.getElementById('hero-old-price');
    if (!el) return;
    el.style.transition = 'opacity .3s';
    el.style.opacity = 0;
    setTimeout(() => {
      el.textContent = f.emoji;
      nm.textContent = f.name;
      pr.textContent = f.price;
      op.textContent = f.old;
      el.style.opacity = 1;
    }, 300);
  }, 3500);
})();

// SCROLL REVEAL OBSERVER
const revealObserver = new IntersectionObserver((entries) => {
  entries.forEach(e => {
    if (e.isIntersecting) { e.target.classList.add('visible'); revealObserver.unobserve(e.target); }
  });
}, { threshold: 0.1 });
document.querySelectorAll('.reveal').forEach(el => revealObserver.observe(el));

// NEWSLETTER
function subscribeNewsletter() {
  const email = document.getElementById('newsletter-email').value.trim();
  if (!email || !email.includes('@')) { showToast('Please enter a valid email address.'); return; }
  document.getElementById('newsletter-email').value = '';
  showToast('🎉 You\'re subscribed! Check your inbox.', 'success');
}

// INITIALIZATION
function init() {
  renderCategories();
  renderHomeProducts();
  buildCategoryFilters();
  applyFilters();
  updateCartUI();
}
init();