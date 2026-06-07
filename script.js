let PRODUCTS = [];
let CATEGORIES = [];

async function loadDatabase() {
  try {
    const response = await fetch('./store_db.json');
    if (!response.ok) throw new Error('Failed to load database');
    const data = await response.json();
    PRODUCTS = data.products;
    CATEGORIES = data.categories;
    init();
  } catch (error) {
    console.error('Error loading database:', error);
    showToast('Помилка при завантаженні даних магазину', 'error');
  }
}

function setCookie(name, value, days = 0) {
  let expires = '';
  if (days > 0) {
    const date = new Date();
    date.setTime(date.getTime() + days * 24 * 3600 * 1000);
    expires = '; expires=' + date.toUTCString();
  }
  document.cookie = `${name}=${encodeURIComponent(value)}${expires}; path=/; SameSite=Lax`;
}

function getCookie(name) {
  const match = document.cookie
    .split('; ')
    .find(row => row.startsWith(name + '='));
  return match ? decodeURIComponent(match.split('=')[1]) : null;
}

function getJsonCookie(name) {
  const raw = getCookie(name);
  if (!raw) return null;
  try { return JSON.parse(raw); } catch { return null; }
}


function deleteCookie(name) {
  document.cookie = `${name}=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/; SameSite=Lax`;
}

function loadCart() {
  const fromLS = localStorage.getItem('nexus_cart');
  if (fromLS) return JSON.parse(fromLS);
  const fromCookie = getJsonCookie('nexus_cart_backup');
  return fromCookie || [];
}

let cart = loadCart();

function saveCart() {
  localStorage.setItem('nexus_cart', JSON.stringify(cart));
  if (cart.length > 0) {
    setCookie('nexus_cart_backup', JSON.stringify(cart), 7);
  } else {
    deleteCookie('nexus_cart_backup');
  }
  setCookie('nexus_cart_count', String(cartCount()), 7);
}

function cartTotal() {
  return cart.reduce((sum, item) => sum + item.price * item.qty, 0);
}

function cartCount() {
  return cart.reduce((sum, item) => sum + item.qty, 0);
}

function stars(rating) {
  const full = Math.floor(rating);
  const half = rating % 1 >= 0.5;
  let s = '★'.repeat(full);
  if (half) s += '½';
  return s;
}

function productCardHTML(p) {
  const inCart = cart.some(c => c.id === p.id);
  return `
    <div class="product-card" data-id="${p.id}">
      <div class="product-card-img">
        <div class="product-card-badges">
          ${p.badge ? `<span class="badge badge--${p.badge}">${badgeLabel(p.badge)}</span>` : ''}
        </div>
        <button class="product-wishlist" title="Додати до бажаного" onclick="event.stopPropagation(); wishlist(${p.id})">♡</button>
        <img src="${p.image}" alt="${p.name}" style="width:100%;height:100%;object-fit:contain;position:relative;z-index:1" />
      </div>
      <div class="product-card-body">
        <div class="product-brand">${p.brand}</div>
        <div class="product-name">${p.name}</div>
        <div class="product-rating">
          <span class="stars" title="${p.rating}">${stars(p.rating)}</span>
          <span class="rating-count">(${p.reviews.toLocaleString('uk-UA')})</span>
        </div>
        <div class="product-pricing">
          <span class="product-price">$${p.price.toLocaleString('uk-UA')}</span>
          ${p.oldPrice ? `<span class="product-old-price">$${p.oldPrice.toLocaleString('uk-UA')}</span>` : ''}
          ${p.discount ? `<span class="product-discount">-${p.discount}%</span>` : ''}
        </div>
        <button class="btn-add-cart ${inCart ? 'added' : ''}"
                onclick="event.stopPropagation(); addToCart(${p.id})"
                aria-label="${inCart ? 'Вже в кошику' : 'Додати до кошика'}: ${p.name}">
          ${inCart
            ? `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><polyline points="20,6 9,17 4,12"/></svg> Додано`
            : `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"/><line x1="3" y1="6" x2="21" y2="6"/><path d="M16 10a4 4 0 0 1-8 0"/></svg> До кошика`
          }
        </button>
      </div>
    </div>
  `;
}

function badgeLabel(badge) {
  const map = { hot:'ХІТ', new:'НОВИНКА', sale:'АКЦІЯ' };
  return map[badge] || badge.toUpperCase();
}


function renderCategories() {
  const grid = document.getElementById('home-categories');
  if (!grid) return;
  grid.innerHTML = CATEGORIES.map(c => {
    const count = c.name === 'Всі'
      ? PRODUCTS.length
      : PRODUCTS.filter(p => p.category === c.name).length;
    return `
      <div class="category-card" onclick="filterCatalogByCategory('${c.name}')">
        <div class="category-icon"><img src="${c.image}" alt="${c.name}" style="width:100%;height:100%;object-fit:contain" /></div>
        <div class="category-name">${c.name}</div>
        <div class="category-count">${count} товарів</div>
      </div>
    `;
  }).join('');
}

function renderHomeProducts() {
  const sortVal = document.getElementById('home-sort')?.value || 'popular';
  let products = [...PRODUCTS];

  if (sortVal === 'popular')    products.sort((a,b) => b.popular - a.popular);
  if (sortVal === 'price-asc')  products.sort((a,b) => a.price - b.price);
  if (sortVal === 'price-desc') products.sort((a,b) => b.price - a.price);

  const grid = document.getElementById('home-products-grid');
  if (grid) grid.innerHTML = products.slice(0, 12).map(productCardHTML).join('');
}

function buildCategoryFilters() {
  const opts = document.getElementById('category-filter-options');
  if (!opts) return;
  const cats = [...new Set(PRODUCTS.map(p => p.category))];
  opts.innerHTML = cats.map(c => `
    <label class="filter-option">
      <input type="checkbox" value="${c}" onchange="applyFilters()" class="cat-checkbox" />
      <span>${c} (${PRODUCTS.filter(p => p.category === c).length})</span>
    </label>
  `).join('');
}

function applyFilters() {
  const checkedCats   = [...document.querySelectorAll('.cat-checkbox:checked')].map(cb => cb.value);
  const minPrice      = parseFloat(document.getElementById('price-min')?.value) || 0;
  const maxPrice      = parseFloat(document.getElementById('price-max')?.value) || Infinity;
  const minRating     = parseFloat(document.querySelector('input[name="rating"]:checked')?.value || 0);
  const search        = (document.getElementById('catalog-search-input')?.value || '').toLowerCase().trim();
  const sort          = document.getElementById('catalog-sort')?.value || 'popular';

  if (search) setCookie('nexus_last_search', search, 1);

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

  const countEl = document.getElementById('catalog-count');
  if (countEl) countEl.textContent = `Знайдено ${results.length} товарів`;

  const grid = document.getElementById('catalog-products-grid');
  if (grid) {
    grid.innerHTML = results.length
      ? results.map(productCardHTML).join('')
      : `<p style="color:var(--text-3);padding:40px 0;grid-column:1/-1;text-align:center">
           😔 Товарів за вашими фільтрами не знайдено.
         </p>`;
  }
}

function resetFilters() {
  document.querySelectorAll('.cat-checkbox').forEach(cb => cb.checked = false);
  const pMin = document.getElementById('price-min');
  const pMax = document.getElementById('price-max');
  if (pMin) pMin.value = '';
  if (pMax) pMax.value = '';
  const r0 = document.querySelector('input[name="rating"][value="0"]');
  if (r0) r0.checked = true;
  const si = document.getElementById('catalog-search-input');
  if (si) si.value = '';
  applyFilters();
}

function filterCatalogByCategory(cat) {
  showPage('catalog');
  setCookie('nexus_last_category', cat, 0.02);
  setTimeout(() => {
    document.querySelectorAll('.cat-checkbox').forEach(cb => {
      cb.checked = (cat !== 'Всі' && cb.value === cat);
    });
    applyFilters();
  }, 50);
}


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
  showToast(`✓ ${product.name.split(' ').slice(0, 3).join(' ')} додано до кошика`, 'success');
  refreshProductButtons();

  const countEl = document.getElementById('cart-count');
  countEl.classList.remove('bump');
  void countEl.offsetWidth;
  countEl.classList.add('bump');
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
  const count = cartCount();
  document.getElementById('cart-count').textContent = count;

  const list   = document.getElementById('cart-items-list');
  const footer = document.getElementById('cart-footer');
  if (!list || !footer) return;

  if (cart.length === 0) {
    list.innerHTML = `
      <div class="cart-empty">
        <div class="cart-empty-icon">🛒</div>
        <p>Ваш кошик порожній.<br/>Додайте чудові товари!</p>
        <button class="btn-ghost" style="margin-top:8px"
                onclick="toggleCart(); showPage('catalog')">
          Переглянути Каталог →
        </button>
      </div>`;
    footer.innerHTML = '';
    return;
  }

  list.innerHTML = cart.map(item => `
    <div class="cart-item" id="cart-item-${item.id}">
      <div class="cart-item-img">${item.emoji}</div>
      <div class="cart-item-info">
        <div class="cart-item-name">${item.name}</div>
        <div class="cart-item-price">$${(item.price * item.qty).toLocaleString('uk-UA')}</div>
        <div class="cart-item-controls">
          <button class="qty-btn" onclick="changeQty(${item.id}, -1)" aria-label="Зменшити кількість">−</button>
          <span class="qty-val">${item.qty}</span>
          <button class="qty-btn" onclick="changeQty(${item.id}, +1)" aria-label="Збільшити кількість">+</button>
        </div>
      </div>
      <button class="cart-item-remove" onclick="removeFromCart(${item.id})" title="Видалити товар" aria-label="Видалити ${item.name}">✕</button>
    </div>
  `).join('');

  const subtotal = cartTotal();
  const shipping = subtotal >= 99 ? 0 : 9.99;
  const total    = subtotal + shipping;
  footer.innerHTML = `
    <div class="cart-summary">
      <div class="cart-row">
        <span>Підсумок</span>
        <span>$${subtotal.toLocaleString('uk-UA', { minimumFractionDigits:2, maximumFractionDigits:2 })}</span>
      </div>
      <div class="cart-row">
        <span>Доставка</span>
        <span>${shipping === 0
          ? '<span style="color:var(--success)">БЕЗКОШТОВНО</span>'
          : '$' + shipping.toFixed(2)}
        </span>
      </div>
      <div class="cart-row total">
        <span>Разом</span>
        <span>$${total.toLocaleString('uk-UA', { minimumFractionDigits:2, maximumFractionDigits:2 })}</span>
      </div>
    </div>
    <button class="btn-primary" style="width:100%;justify-content:center;padding:14px"
            onclick="openOrderModal()">
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
        <polyline points="9,11 12,14 22,4"/>
        <path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/>
      </svg>
      Оформити замовлення (${count} товар${count === 1 ? '' : 'ів'})
    </button>
  `;
}

function refreshProductButtons() {
  document.querySelectorAll('.product-card').forEach(card => {
    const id  = parseInt(card.dataset.id);
    const btn = card.querySelector('.btn-add-cart');
    if (!btn) return;
    const inCart = cart.some(c => c.id === id);
    btn.className = 'btn-add-cart' + (inCart ? ' added' : '');
    btn.setAttribute('aria-label', (inCart ? 'Вже в кошику' : 'Додати до кошика'));
    btn.innerHTML = inCart
      ? `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><polyline points="20,6 9,17 4,12"/></svg> Додано`
      : `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"/><line x1="3" y1="6" x2="21" y2="6"/><path d="M16 10a4 4 0 0 1-8 0"/></svg> До кошика`;
  });
}

function toggleCart() {
  document.getElementById('cart-sidebar').classList.toggle('open');
  document.getElementById('cart-overlay').classList.toggle('open');
}


function openOrderModal() {
  if (cart.length === 0) { showToast('Ваш кошик порожній!'); return; }
  toggleCart();
  document.getElementById('order-modal').classList.add('open');
}

function closeOrderModal() {
  document.getElementById('order-modal').classList.remove('open');
}

function submitOrder() {
  const name    = document.getElementById('order-name').value.trim();
  const phone   = document.getElementById('order-phone').value.trim();
  const email   = document.getElementById('order-email').value.trim();
  const address = document.getElementById('order-address').value.trim();

  if (!name || !phone) {
    showToast("Будь ласка, введіть ім'я та номер телефону.");
    return;
  }

  const customerData = { name, phone, email, address };
  setCookie('nexus_customer', JSON.stringify(customerData), 30);

  const orderData = {
    id:       'NX-' + Date.now(),
    date:     new Date().toLocaleDateString('uk-UA'),
    items:    cart.map(i => ({ id: i.id, name: i.name, qty: i.qty, price: i.price })),
    total:    cartTotal(),
    customer: customerData,
  };
  setCookie('nexus_last_order', JSON.stringify(orderData), 30);

  closeOrderModal();

  cart = [];
  saveCart();
  updateCartUI();
  refreshProductButtons();

  document.getElementById('success-modal').classList.add('open');
}

function closeSuccessModal() {
  document.getElementById('success-modal').classList.remove('open');
}


function showToast(msg, type = '') {
  const container = document.getElementById('toast-container');
  const toast = document.createElement('div');
  toast.className = 'toast' + (type ? ' ' + type : '');
  toast.textContent = msg;
  container.appendChild(toast);
  setTimeout(() => toast.remove(), 2600);
}

function showPage(name) {
  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  const page = document.getElementById('page-' + name);
  if (page) page.classList.add('active');
  window.scrollTo(0, 0);
  setCookie('nexus_last_page', name, 0);
  if (name === 'catalog') { applyFilters(); }
  if (name === 'home')    { renderHomeProducts(); }
}

function setActive(el) {
  document.querySelectorAll('.nav-links a').forEach(a => a.classList.remove('active'));
  el.classList.add('active');
}

function toggleMobileNav() {
  document.getElementById('mobile-nav').classList.toggle('open');
}
function closeMobileNav() {
  document.getElementById('mobile-nav').classList.remove('open');
}


function handleNavSearch(val) {
  if (val.trim()) {
    showPage('catalog');
    const si = document.getElementById('catalog-search-input');
    if (si) si.value = val;
    applyFilters();
  }
}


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


function wishlist(id) {
  const p = PRODUCTS.find(x => x.id === id);
  if (!p) return;
  let wl = getJsonCookie('nexus_wishlist') || [];
  if (!wl.includes(id)) {
    wl.push(id);
    setCookie('nexus_wishlist', JSON.stringify(wl), 30);
    showToast(`♥ ${p.name.split(' ').slice(0, 3).join(' ')} збережено в бажаних`);
  } else {
    showToast(`♥ ${p.name.split(' ').slice(0, 3).join(' ')} вже в бажаних`);
  }
}

(function startTimer() {
  const KEY = 'nexus_timer_end';
  if (!sessionStorage.getItem(KEY)) {
    sessionStorage.setItem(KEY, Date.now() + (8 * 3600 + 34 * 60 + 12) * 1000);
  }
  function tick() {
    const remaining = Math.max(0, Number(sessionStorage.getItem(KEY)) - Date.now());
    const h   = Math.floor(remaining / 3600000);
    const m   = Math.floor((remaining % 3600000) / 60000);
    const s   = Math.floor((remaining % 60000) / 1000);
    const pad = n => String(n).padStart(2, '0');
    const th  = document.getElementById('timer-h');
    const tm  = document.getElementById('timer-m');
    const ts  = document.getElementById('timer-s');
    if (th) th.textContent = pad(h);
    if (tm) tm.textContent = pad(m);
    if (ts) ts.textContent = pad(s);
  }
  tick();
  setInterval(tick, 1000);
})();

(function heroCarousel() {
  const featured = [
    { emoji: '📱', name: 'iPhone 16 Pro Max',   price: '$1,199', old: '$1,399' },
    { emoji: '💻', name: 'MacBook Pro M4',       price: '$2,499', old: '$2,999' },
    { emoji: '🎧', name: 'Sony WH-1000XM6',     price: '$349',   old: '$499'   },
    { emoji: '🎮', name: 'PlayStation 5 Pro',    price: '$699',   old: '$799'   },
  ];
  let idx = 0;
  setInterval(() => {
    idx = (idx + 1) % featured.length;
    const f  = featured[idx];
    const el = document.getElementById('hero-emoji');
    const nm = document.getElementById('hero-product-name');
    const pr = document.getElementById('hero-price');
    const op = document.getElementById('hero-old-price');
    if (!el) return;
    el.style.transition = 'opacity .3s';
    el.style.opacity    = 0;
    setTimeout(() => {
      el.textContent  = f.emoji;
      nm.textContent  = f.name;
      pr.textContent  = f.price;
      op.textContent  = f.old;
      el.style.opacity = 1;
    }, 300);
  }, 3500);
})();

const revealObserver = new IntersectionObserver((entries) => {
  entries.forEach(e => {
    if (e.isIntersecting) {
      e.target.classList.add('visible');
      revealObserver.unobserve(e.target);
    }
  });
}, { threshold: 0.1 });
document.querySelectorAll('.reveal').forEach(el => revealObserver.observe(el));


function subscribeNewsletter() {
  const emailEl = document.getElementById('newsletter-email');
  const email   = emailEl?.value.trim() || '';
  if (!email || !email.includes('@')) {
    showToast('Будь ласка, введіть коректну адресу електронної пошти.');
    return;
  }

  setCookie('nexus_newsletter', email, 365);
  if (emailEl) emailEl.value = '';
  showToast('🎉 Ви підписалися! Перевірте свою пошту.', 'success');
}


function initCookieBanner() {
  const consent = getCookie('nexus_cookie_consent');
  const banner  = document.getElementById('cookie-banner');
  if (!banner) return;

  if (!consent) {
    setTimeout(() => banner.classList.add('visible'), 1200);
  }

  const customer = getJsonCookie('nexus_customer');
  if (customer) {
    const nameEl    = document.getElementById('order-name');
    const phoneEl   = document.getElementById('order-phone');
    const emailEl   = document.getElementById('order-email');
    const addressEl = document.getElementById('order-address');
    if (nameEl    && customer.name)    nameEl.value    = customer.name;
    if (phoneEl   && customer.phone)   phoneEl.value   = customer.phone;
    if (emailEl   && customer.email)   emailEl.value   = customer.email;
    if (addressEl && customer.address) addressEl.value = customer.address;
  }
}


function acceptCookies() {
  setCookie('nexus_cookie_consent', 'accepted', 365);
  hideCookieBanner();
  showToast('✓ Налаштування cookies збережено', 'success');
}

function declineCookies() {
  setCookie('nexus_cookie_consent', 'declined', 365);
  deleteCookie('nexus_wishlist');
  deleteCookie('nexus_last_search');
  deleteCookie('nexus_last_category');
  hideCookieBanner();
}

function hideCookieBanner() {
  const banner = document.getElementById('cookie-banner');
  if (banner) {
    banner.classList.remove('visible');
    banner.classList.add('hidden');
  }
}


function init() {
  renderCategories();
  renderHomeProducts();
  buildCategoryFilters();
  applyFilters();
  updateCartUI();
  initCookieBanner(); 

  const lastSearch = getCookie('nexus_last_search');
  if (lastSearch) {
    const si = document.getElementById('nav-search-input');
    if (si) si.placeholder = `Останній пошук: ${lastSearch}`;
  }
}
loadDatabase();
