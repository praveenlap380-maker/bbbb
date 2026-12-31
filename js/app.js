/* Craft By Meshaa — storefront application (vanilla JavaScript) */
(function () {
  'use strict';

  const PRODUCTS = window.CBM_PRODUCTS || [];
  const COLLECTIONS = window.CBM_COLLECTIONS || [];
  const REVIEWS = window.CBM_REVIEWS || [];
  const FREE_SHIPPING_THRESHOLD = 35000;
  const BASE_SHIPPING = 650;
  const EXPRESS_SHIPPING = 1500;
  const STORAGE_KEYS = {
    cart: 'cbm_cart_v1',
    wishlist: 'cbm_wishlist_v1',
    promo: 'cbm_promo_v1',
    orders: 'cbm_orders_v1',
    newsletter: 'cbm_newsletter_v1',
    inquiries: 'cbm_inquiries_v1'
  };

  const ICONS = {
    search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.8-3.8"/>',
    heart: '<path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8l1.1 1.1L12 21l7.8-7.5 1.1-1.1a5.5 5.5 0 0 0-.1-7.8Z"/>',
    bag: '<path d="M6 7h12l1 14H5L6 7Z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/>',
    menu: '<path d="M3 8h18M3 16h18"/>',
    close: '<path d="m6 6 12 12M18 6 6 18"/>',
    arrowRight: '<path d="M4 12h16m-6-6 6 6-6 6"/>',
    arrowLeft: '<path d="M20 12H4m6-6-6 6 6 6"/>',
    arrowUpRight: '<path d="M7 17 17 7M7 7h10v10"/>',
    chevronDown: '<path d="m6 9 6 6 6-6"/>',
    chevronLeft: '<path d="m15 18-6-6 6-6"/>',
    chevronRight: '<path d="m9 18 6-6-6-6"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    minus: '<path d="M5 12h14"/>',
    eye: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/>',
    trash: '<path d="M4 7h16M9 7V4h6v3m-8 0 1 13h8l1-13"/>',
    check: '<path d="m5 12 4 4L19 6"/>',
    star: '<path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2L12 17.3l-5.6 2.9 1.1-6.2L3 9.6l6.2-.9L12 3Z"/>',
    expand: '<path d="M8 3H3v5m13-5h5v5M8 21H3v-5m13 5h5v-5"/>',
    filter: '<path d="M4 6h16M7 12h10m-7 6h4"/>',
    mail: '<rect x="3" y="5" width="18" height="14" rx="1"/><path d="m3 7 9 6 9-6"/>',
    phone: '<path d="M5 4h4l2 5-2.5 1.5a15 15 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2Z"/>',
    pin: '<path d="M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.5"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    truck: '<path d="M3 6h11v11H3zM14 10h4l3 3v4h-7z"/><circle cx="7" cy="18" r="2"/><circle cx="17" cy="18" r="2"/>',
    sparkle: '<path d="m12 3 1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3ZM19 17v4m-2-2h4"/>'
  };

  function icon(name, cls = '') {
    return `<svg class="icon ${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.45" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name] || ICONS.arrowRight}</svg>`;
  }

  function escapeHTML(value) {
    return String(value ?? '').replace(/[&<>'"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' }[ch]));
  }

  function formatLKR(value) {
    return 'LKR ' + Math.round(Number(value) || 0).toLocaleString('en-US');
  }

  function getProduct(id) {
    return PRODUCTS.find(p => p.id === id);
  }

  function readStorage(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (e) {
      return fallback;
    }
  }

  function writeStorage(key, value) {
    try {
      localStorage.setItem(key, typeof value === 'string' ? value : JSON.stringify(value));
    } catch (e) { /* storage unavailable */ }
  }

  function readStringStorage(key, fallback = '') {
    try { return localStorage.getItem(key) || fallback; } catch (e) { return fallback; }
  }

  let cart = (Array.isArray(readStorage(STORAGE_KEYS.cart, [])) ? readStorage(STORAGE_KEYS.cart, []) : [])
    .filter(item => item && getProduct(item.id) && item.qty > 0)
    .map(item => ({ ...item, qty: Math.min(10, Math.max(1, Number(item.qty) || 1)) }));
  let wishlist = (Array.isArray(readStorage(STORAGE_KEYS.wishlist, [])) ? readStorage(STORAGE_KEYS.wishlist, []) : [])
    .filter(id => Boolean(getProduct(id)));
  let promoCode = readStringStorage(STORAGE_KEYS.promo, '').toUpperCase();

  function persistCart() {
    writeStorage(STORAGE_KEYS.cart, cart);
    syncCommerceUI();
  }

  function persistWishlist() {
    writeStorage(STORAGE_KEYS.wishlist, wishlist);
    updateBadges();
    document.querySelectorAll('[data-wishlist]').forEach(btn => {
      const active = wishlist.includes(btn.dataset.wishlist);
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', String(active));
      btn.setAttribute('aria-label', active ? 'Remove from wishlist' : 'Add to wishlist');
    });
    if (document.body.dataset.page === 'wishlist' && typeof refreshWishlistPage === 'function') refreshWishlistPage();
  }

  function cartCount() {
    return cart.reduce((sum, item) => sum + item.qty, 0);
  }

  function cartSubtotal() {
    return cart.reduce((sum, item) => {
      const p = getProduct(item.id);
      return sum + (p ? p.price * item.qty : 0);
    }, 0);
  }

  function cartDiscount(subtotal = cartSubtotal()) {
    return promoCode === 'MESHA10' ? Math.round(subtotal * 0.1) : 0;
  }

  function standardShipping(subtotal = cartSubtotal()) {
    if (!cart.length) return 0;
    return (subtotal - cartDiscount(subtotal)) >= FREE_SHIPPING_THRESHOLD ? 0 : BASE_SHIPPING;
  }

  function cartItemKey(item) {
    return `${item.id}__${item.size}__${item.color}`;
  }

  function addToCart(id, size, color, qty = 1, openDrawer = false) {
    const p = getProduct(id);
    if (!p) return;
    const chosenSize = size || (p.sizes.includes('M') ? 'M' : p.sizes[0]);
    const chosenColor = color || p.colors[0].name;
    const quantity = Math.min(10, Math.max(1, Number(qty) || 1));
    const candidate = { id, size: chosenSize, color: chosenColor, qty: quantity };
    const key = cartItemKey(candidate);
    const existingIndex = cart.findIndex(item => cartItemKey(item) === key);
    if (existingIndex >= 0) {
      cart[existingIndex].qty = Math.min(10, cart[existingIndex].qty + quantity);
    } else {
      cart.push(candidate);
    }
    persistCart();
    showToast(`${p.name} added to your bag`, 'bag');
    document.querySelectorAll('[data-open-cart]').forEach(btn => {
      btn.classList.remove('bump');
      requestAnimationFrame(() => btn.classList.add('bump'));
    });
    if (openDrawer) openCart();
  }

  function toggleWishlist(id) {
    const p = getProduct(id);
    if (!p) return;
    const exists = wishlist.includes(id);
    wishlist = exists ? wishlist.filter(item => item !== id) : [...wishlist, id];
    persistWishlist();
    showToast(exists ? `${p.name} removed from wishlist` : `${p.name} saved to wishlist`, 'heart');
  }

  function starsMarkup(rating = 5) {
    return `<span class="stars" aria-label="${rating} out of 5 stars">${Array.from({ length: 5 }, () => icon('star')).join('')}</span>`;
  }

  function productCardHTML(p, options = {}) {
    const inWishlist = wishlist.includes(p.id);
    const extraClass = options.className || '';
    const badge = p.badge ? `<span class="product-badge ${p.badge === 'Limited' ? 'badge-dark' : ''}">${escapeHTML(p.badge)}</span>` : '';
    const alt = p.altImage || p.image;
    return `
      <article class="product-card ${extraClass}" data-product-card="${p.id}">
        <div class="product-media">
          <a class="product-image-link" href="product.html?id=${encodeURIComponent(p.id)}" aria-label="View ${escapeHTML(p.name)}" data-cursor-label="View">
            <img class="product-img-main" src="${p.image}" alt="${escapeHTML(p.name)}" loading="lazy" width="800" height="1100">
            <img class="product-img-alt" src="${alt}" alt="" loading="lazy" width="800" height="1100" aria-hidden="true">
          </a>
          ${badge}
          <button type="button" class="wishlist-btn ${inWishlist ? 'is-active' : ''}" data-wishlist="${p.id}" aria-label="${inWishlist ? 'Remove from wishlist' : 'Add to wishlist'}" aria-pressed="${inWishlist}">
            ${icon('heart')}
          </button>
          <button type="button" class="quick-view-btn" data-quick-view="${p.id}" aria-label="Quick view ${escapeHTML(p.name)}">
            ${icon('eye')}<span>Quick View</span>
          </button>
        </div>
        <div class="product-info">
          <div class="product-meta-line">
            <a href="shop.html?category=${encodeURIComponent(p.category)}" class="product-category">${escapeHTML(p.category)}</a>
            <span class="product-rating">${icon('star')} ${p.rating.toFixed(1)}</span>
          </div>
          <h3 class="product-name"><a href="product.html?id=${encodeURIComponent(p.id)}">${escapeHTML(p.name)}</a></h3>
          <div class="product-price-row">
            <span class="product-price">${formatLKR(p.price)}</span>
            <span class="product-swatches" aria-label="Available in ${p.colors.length} colours">${p.colors.map(c => `<i style="background:${c.hex}" title="${escapeHTML(c.name)}"></i>`).join('')}</span>
          </div>
          <button type="button" class="card-add-btn" data-add-cart="${p.id}">
            <span>Add to Cart</span>${icon('plus')}
          </button>
        </div>
      </article>`;
  }

  function brandWordmark(compact = false) {
    return `<span class="wordmark-top">CRAFT BY</span><span class="wordmark-main">MESHA<span class="wordmark-a">a</span></span>`;
  }

  function renderHeader() {
    const host = document.getElementById('site-header');
    if (!host) return;
    const page = document.body.dataset.page || '';
    const active = key => (page === key || (key === 'shop' && page === 'product')) ? 'is-current' : '';
    host.innerHTML = `
      <div class="announcement-bar" aria-label="Store announcement">
        <div class="marquee-track" aria-hidden="true">
          ${Array.from({ length: 2 }, () => `<span>COMPLIMENTARY DELIVERY OVER LKR 35,000 <b>✦</b> HANDCRAFTED IN SRI LANKA <b>✦</b> THE NEW ATELIER EDIT IS HERE <b>✦</b> PRIVATE FITTINGS IN COLOMBO <b>✦</b> </span>`).join('')}
        </div>
      </div>
      <header class="site-header" id="main-header">
        <div class="header-inner container-wide">
          <div class="header-left">
            <button type="button" class="icon-btn menu-toggle" data-open-menu aria-label="Open navigation menu" aria-expanded="false">${icon('menu')}</button>
            <nav class="desktop-nav" aria-label="Primary navigation">
              <a href="shop.html" class="${active('shop')}">Shop</a>
              <a href="shop.html?sort=newest" class="hide-1050">New In</a>
              <a href="collections.html" class="${active('collections')}">Collections</a>
              <a href="about.html" class="${active('about')}">Our Story</a>
            </nav>
          </div>
          <a href="index.html" class="header-logo" aria-label="Craft By Meshaa home">${brandWordmark(true)}</a>
          <div class="header-right">
            <a href="contact.html" class="contact-nav-link ${active('contact')}">Contact</a>
            <button type="button" class="icon-btn" data-open-search aria-label="Search products">${icon('search')}</button>
            <a href="wishlist.html" class="icon-btn wishlist-header-link ${active('wishlist')}" aria-label="Wishlist, ${wishlist.length} items">${icon('heart')}<span class="count-badge wishlist-count" ${wishlist.length ? '' : 'hidden'}>${wishlist.length}</span></a>
            <button type="button" class="icon-btn cart-header-btn" data-open-cart aria-label="Shopping bag">${icon('bag')}<span class="count-badge cart-count" ${cartCount() ? '' : 'hidden'}>${cartCount()}</span></button>
          </div>
        </div>
      </header>`;
  }

  function renderFooter() {
    const host = document.getElementById('site-footer');
    if (!host) return;
    host.innerHTML = `
      <footer class="site-footer">
        <div class="footer-top container-wide">
          <div class="footer-intro">
            <a href="index.html" class="footer-brand" aria-label="Craft By Meshaa home">${brandWordmark()}</a>
            <p>Considered womenswear, crafted in small batches in Colombo. Natural fabrics, unhurried hands, and silhouettes made to be lived in.</p>
            <form class="footer-newsletter" data-newsletter-form novalidate>
              <label for="footer-newsletter-email">Join the Atelier Letters</label>
              <div class="newsletter-inline">
                <input id="footer-newsletter-email" name="email" type="email" autocomplete="email" placeholder="Your email address" required aria-label="Email address">
                <button type="submit" class="icon-btn" aria-label="Subscribe to newsletter">${icon('arrowRight')}</button>
              </div>
              <p class="form-feedback" aria-live="polite"></p>
            </form>
          </div>
          <div class="footer-columns">
            <div class="footer-col">
              <h3>Shop</h3>
              <a href="shop.html">All Pieces</a>
              <a href="shop.html?sort=newest">New Arrivals</a>
              <a href="shop.html?sort=bestsellers">Best Sellers</a>
              <a href="shop.html?category=Dresses">Dresses</a>
              <a href="shop.html?category=Accessories">Adornments</a>
            </div>
            <div class="footer-col">
              <h3>The House</h3>
              <a href="about.html">Our Story</a>
              <a href="collections.html">Collections</a>
              <a href="contact.html">Appointments</a>
              <a href="wishlist.html">Saved Pieces</a>
              <button type="button" class="link-button" data-open-info="track">Track an Order</button>
            </div>
            <div class="footer-col">
              <h3>Care & Service</h3>
              <button type="button" class="link-button" data-open-size-guide>Size Guide</button>
              <button type="button" class="link-button" data-open-info="shipping">Shipping & Delivery</button>
              <button type="button" class="link-button" data-open-info="returns">Returns & Exchanges</button>
              <a href="contact.html#faq">Frequently Asked</a>
              <a href="contact.html">Contact Us</a>
            </div>
          </div>
        </div>
        <div class="footer-middle container-wide">
          <div class="footer-address">
            <span>ATELIER & SHOWROOM</span>
            <p>27 Park Street, Colombo 02, Sri Lanka<br>Tue – Sat · 10:00 – 18:00 · By appointment</p>
          </div>
          <div class="footer-socials" aria-label="Social links">
            <a href="https://www.instagram.com/" target="_blank" rel="noopener noreferrer">Instagram ${icon('arrowUpRight')}</a>
            <a href="https://www.pinterest.com/" target="_blank" rel="noopener noreferrer">Pinterest ${icon('arrowUpRight')}</a>
            <a href="https://www.facebook.com/" target="_blank" rel="noopener noreferrer">Facebook ${icon('arrowUpRight')}</a>
          </div>
          <div class="payment-marks" aria-label="Accepted payment methods"><span>VISA</span><span>Mastercard</span><span>AMEX</span><span>COD</span></div>
        </div>
        <div class="footer-bottom container-wide">
          <p>© 2026 Craft By Meshaa. All rights reserved.</p>
          <div><button type="button" class="link-button" data-open-info="privacy">Privacy</button><button type="button" class="link-button" data-open-info="terms">Terms</button></div>
          <p class="currency-note">Sri Lanka · LKR</p>
        </div>
      </footer>`;
  }

  function renderOverlays() {
    const host = document.getElementById('global-overlays');
    if (!host) return;
    host.innerHTML = `
      <div class="page-curtain" aria-hidden="true"><div class="curtain-mark">CM<span>a</span></div></div>
      <div class="scroll-progress" aria-hidden="true"><span id="scroll-progress-bar"></span></div>

      <div class="mobile-menu" id="mobile-menu" aria-hidden="true" role="dialog" aria-modal="true" aria-label="Navigation menu">
        <div class="mobile-menu-head">
          <a href="index.html" class="mobile-menu-logo" aria-label="Craft By Meshaa home">${brandWordmark()}</a>
          <button type="button" class="icon-btn" data-close-menu aria-label="Close menu">${icon('close')}</button>
        </div>
        <div class="mobile-menu-body">
          <nav class="mobile-nav-links" aria-label="Mobile navigation">
            <a href="shop.html" class="mobile-nav-item">Shop All <span>01</span></a>
            <div class="mobile-accordion">
              <button type="button" class="mobile-nav-item" data-menu-accordion aria-expanded="false">Categories ${icon('plus')}</button>
              <div class="mobile-subnav" hidden>
                ${['Dresses', 'Co-ords', 'Shirts', 'Tailoring', 'Accessories'].map(cat => `<a href="shop.html?category=${encodeURIComponent(cat)}">${cat}</a>`).join('')}
              </div>
            </div>
            <a href="shop.html?sort=newest" class="mobile-nav-item">New Arrivals <span>02</span></a>
            <a href="collections.html" class="mobile-nav-item">Collections <span>03</span></a>
            <a href="about.html" class="mobile-nav-item">Our Story <span>04</span></a>
            <a href="contact.html" class="mobile-nav-item">Contact & Appointments <span>05</span></a>
          </nav>
          <div class="mobile-menu-visual">
            <img src="assets/images/serein-coord.webp" alt="Craft By Meshaa linen edit" id="mobile-menu-preview">
            <p>COLOMBO · SRI LANKA</p>
          </div>
        </div>
        <div class="mobile-menu-foot">
          <a href="wishlist.html">${icon('heart')} Wishlist (<span class="wishlist-text-count">${wishlist.length}</span>)</a>
          <button type="button" data-open-search>${icon('search')} Search</button>
          <a href="mailto:hello@craftbymeshaa.com">hello@craftbymeshaa.com</a>
        </div>
      </div>

      <div class="drawer-backdrop" id="cart-backdrop" data-close-cart aria-hidden="true"></div>
      <aside class="cart-drawer" id="cart-drawer" aria-hidden="true" aria-labelledby="cart-drawer-title" role="dialog" aria-modal="true">
        <div id="cart-drawer-content"></div>
      </aside>

      <div class="search-overlay" id="search-overlay" aria-hidden="true" role="dialog" aria-modal="true" aria-label="Search the collection">
        <div class="search-top container-wide">
          <span class="search-eyebrow">Search Craft By Meshaa</span>
          <button type="button" class="icon-btn" data-close-search aria-label="Close search">${icon('close')}</button>
        </div>
        <div class="search-body container-narrow">
          <form class="search-main-form" id="search-main-form" role="search">
            <label class="sr-only" for="global-search-input">Search by piece, category or fabric</label>
            <input type="search" id="global-search-input" placeholder="What are you looking for?" autocomplete="off">
            <button type="submit" class="icon-btn" aria-label="Submit search">${icon('arrowRight')}</button>
          </form>
          <div class="search-suggestions">
            <span>Popular searches</span>
            ${['Linen', 'Dresses', 'Black', 'Blazer', 'Gold'].map(term => `<button type="button" data-search-suggestion="${term}">${term}</button>`).join('')}
          </div>
          <div id="search-results" class="search-results" aria-live="polite"></div>
        </div>
      </div>

      <div class="modal-shell" id="modal-shell" aria-hidden="true">
        <div class="modal-backdrop" data-close-modal aria-hidden="true"></div>
        <div class="modal-dialog" id="modal-dialog" role="dialog" aria-modal="true" aria-labelledby="modal-title">
          <button type="button" class="icon-btn modal-close" data-close-modal aria-label="Close dialog">${icon('close')}</button>
          <div id="modal-content"></div>
        </div>
      </div>

      <div class="toast-region" id="toast-region" aria-live="polite" aria-atomic="false"></div>
    `;
    renderCartDrawer();
    renderSearchResults('');
  }

  function renderCartDrawer() {
    const host = document.getElementById('cart-drawer-content');
    if (!host) return;
    const subtotal = cartSubtotal();
    const discount = cartDiscount(subtotal);
    const shipping = standardShipping(subtotal);
    const remaining = Math.max(0, FREE_SHIPPING_THRESHOLD - (subtotal - discount));
    const progress = Math.min(100, ((subtotal - discount) / FREE_SHIPPING_THRESHOLD) * 100);

    const itemsHTML = cart.length ? cart.map((item, index) => {
      const p = getProduct(item.id);
      if (!p) return '';
      return `
        <div class="cart-item">
          <a href="product.html?id=${p.id}" class="cart-item-img"><img src="${p.image}" alt="${escapeHTML(p.name)}" width="160" height="210"></a>
          <div class="cart-item-body">
            <div class="cart-item-head">
              <a href="product.html?id=${p.id}" class="cart-item-name">${escapeHTML(p.name)}</a>
              <button type="button" class="cart-remove" data-cart-remove="${index}" aria-label="Remove ${escapeHTML(p.name)}">${icon('trash')}</button>
            </div>
            <p class="cart-item-variant">${escapeHTML(item.color)} · Size ${escapeHTML(item.size)}</p>
            <div class="cart-item-bottom">
              <div class="qty-control qty-small" aria-label="Quantity">
                <button type="button" data-cart-dec="${index}" aria-label="Decrease quantity">${icon('minus')}</button>
                <span aria-live="polite">${item.qty}</span>
                <button type="button" data-cart-inc="${index}" aria-label="Increase quantity" ${item.qty >= 10 ? 'disabled' : ''}>${icon('plus')}</button>
              </div>
              <strong>${formatLKR(p.price * item.qty)}</strong>
            </div>
          </div>
        </div>`;
    }).join('') : `
      <div class="cart-empty">
        <div class="cart-empty-icon">${icon('bag')}</div>
        <h3>Your bag is beautifully empty.</h3>
        <p>Explore handcrafted silhouettes and find your next signature piece.</p>
        <a href="shop.html" class="btn btn-dark">Explore the Collection ${icon('arrowRight')}</a>
      </div>`;

    host.innerHTML = `
      <div class="cart-drawer-head">
        <div><h2 id="cart-drawer-title">Your Bag</h2><span>${cartCount()} ${cartCount() === 1 ? 'piece' : 'pieces'}</span></div>
        <button type="button" class="icon-btn" data-close-cart aria-label="Close shopping bag">${icon('close')}</button>
      </div>
      ${cart.length ? `
        <div class="shipping-progress">
          <p>${remaining > 0 ? `Add <strong>${formatLKR(remaining)}</strong> more for complimentary delivery` : `You have unlocked <strong>complimentary delivery</strong>`}</p>
          <div class="progress-track"><span style="width:${progress}%"></span></div>
        </div>` : ''}
      <div class="cart-items">${itemsHTML}</div>
      ${cart.length ? `
        <div class="cart-drawer-foot">
          <form class="cart-promo" id="cart-promo-form">
            <input type="text" name="promo" value="${escapeHTML(promoCode)}" placeholder="Promo code (try MESHA10)" aria-label="Promo code">
            <button type="submit" class="text-button">${promoCode === 'MESHA10' ? 'Applied' : 'Apply'}</button>
          </form>
          ${promoCode && promoCode !== 'MESHA10' ? `<p class="field-note error">Invalid code. Try MESHA10.</p>` : promoCode === 'MESHA10' ? `<p class="field-note success">MESHA10 applied — 10% off. <button type="button" data-remove-promo>Remove</button></p>` : ''}
          <div class="cart-totals">
            <div><span>Subtotal</span><span>${formatLKR(subtotal)}</span></div>
            ${discount ? `<div class="discount-line"><span>Atelier offer (10%)</span><span>−${formatLKR(discount)}</span></div>` : ''}
            <div><span>Standard delivery</span><span>${shipping === 0 ? 'Complimentary' : formatLKR(shipping)}</span></div>
            <div class="cart-grand-total"><span>Estimated total</span><strong>${formatLKR(subtotal - discount + shipping)}</strong></div>
          </div>
          <a href="checkout.html" class="btn btn-dark btn-full">Proceed to Checkout ${icon('arrowRight')}</a>
          <button type="button" class="continue-shopping" data-close-cart>Continue shopping</button>
        </div>` : ''}
    `;
  }

  function updateBadges() {
    const count = cartCount();
    document.querySelectorAll('.cart-count').forEach(el => { el.textContent = count; el.hidden = count === 0; });
    document.querySelectorAll('.wishlist-count').forEach(el => { el.textContent = wishlist.length; el.hidden = wishlist.length === 0; });
    document.querySelectorAll('.wishlist-text-count').forEach(el => { el.textContent = wishlist.length; });
  }

  function syncCommerceUI() {
    updateBadges();
    renderCartDrawer();
    if (document.body.dataset.page === 'checkout' && typeof refreshCheckoutSummary === 'function') refreshCheckoutSummary();
  }

  function showToast(message, iconName = 'check') {
    const region = document.getElementById('toast-region');
    if (!region) return;
    const toast = document.createElement('div');
    toast.className = 'toast';
    toast.innerHTML = `<span class="toast-icon">${icon(iconName)}</span><p>${escapeHTML(message)}</p><button type="button" data-open-cart class="toast-action">View bag</button>`;
    region.appendChild(toast);
    requestAnimationFrame(() => toast.classList.add('is-visible'));
    const timer = setTimeout(() => {
      toast.classList.remove('is-visible');
      setTimeout(() => toast.remove(), 320);
    }, 3800);
    toast.addEventListener('click', e => {
      if (e.target.closest('[data-open-cart]')) clearTimeout(timer);
    });
  }

  let lastFocusedElement = null;

  function syncBodyLock() {
    const anyOpen = document.querySelector('.cart-drawer.is-open, .mobile-menu.is-open, .search-overlay.is-open, .modal-shell.is-open');
    document.body.classList.toggle('overlay-open', Boolean(anyOpen));
  }

  function openCart() {
    closeModal();
    closeMenu();
    closeSearch();
    lastFocusedElement = document.activeElement;
    document.getElementById('cart-drawer').classList.add('is-open');
    document.getElementById('cart-drawer').setAttribute('aria-hidden', 'false');
    document.getElementById('cart-backdrop').classList.add('is-open');
    syncBodyLock();
    setTimeout(() => document.querySelector('#cart-drawer [data-close-cart]')?.focus(), 60);
  }

  function closeCart() {
    document.getElementById('cart-drawer')?.classList.remove('is-open');
    document.getElementById('cart-drawer')?.setAttribute('aria-hidden', 'true');
    document.getElementById('cart-backdrop')?.classList.remove('is-open');
    syncBodyLock();
  }

  function openMenu() {
    closeCart();
    closeSearch();
    lastFocusedElement = document.activeElement;
    document.getElementById('mobile-menu').classList.add('is-open');
    document.getElementById('mobile-menu').setAttribute('aria-hidden', 'false');
    document.querySelector('[data-open-menu]')?.setAttribute('aria-expanded', 'true');
    syncBodyLock();
    setTimeout(() => document.querySelector('#mobile-menu [data-close-menu]')?.focus(), 60);
  }

  function closeMenu() {
    document.getElementById('mobile-menu')?.classList.remove('is-open');
    document.getElementById('mobile-menu')?.setAttribute('aria-hidden', 'true');
    document.querySelector('[data-open-menu]')?.setAttribute('aria-expanded', 'false');
    syncBodyLock();
  }

  function renderSearchResults(query) {
    const host = document.getElementById('search-results');
    if (!host) return;
    const q = query.trim().toLowerCase();
    const matches = q
      ? PRODUCTS.filter(p => [p.name, p.category, p.collection, p.short, p.fabric, ...p.colors.map(c => c.name)].join(' ').toLowerCase().includes(q))
      : PRODUCTS.filter(p => p.bestSeller).slice(0, 4);
    host.innerHTML = `
      <div class="search-results-head"><span>${q ? `${matches.length} results for “${escapeHTML(query)}”` : 'Most-loved pieces'}</span>${q ? `<a href="shop.html?q=${encodeURIComponent(query)}">View all in shop ${icon('arrowRight')}</a>` : ''}</div>
      ${matches.length ? `<div class="search-result-grid">${matches.slice(0, 4).map(p => `
        <a href="product.html?id=${p.id}" class="search-result-item">
          <img src="${p.image}" alt="${escapeHTML(p.name)}" width="160" height="210">
          <div><span>${escapeHTML(p.category)}</span><strong>${escapeHTML(p.name)}</strong><small>${formatLKR(p.price)}</small></div>
        </a>`).join('')}</div>` : `
        <div class="search-empty"><p>No pieces match “${escapeHTML(query)}”.</p><a href="shop.html" class="text-arrow-link">Browse the full collection ${icon('arrowRight')}</a></div>`}
    `;
  }

  function openSearch() {
    closeCart();
    closeMenu();
    lastFocusedElement = document.activeElement;
    const overlay = document.getElementById('search-overlay');
    overlay.classList.add('is-open');
    overlay.setAttribute('aria-hidden', 'false');
    syncBodyLock();
    setTimeout(() => document.getElementById('global-search-input')?.focus(), 80);
  }

  function closeSearch() {
    document.getElementById('search-overlay')?.classList.remove('is-open');
    document.getElementById('search-overlay')?.setAttribute('aria-hidden', 'true');
    syncBodyLock();
  }

  function openModal(content, extraClass = '') {
    closeCart();
    closeMenu();
    closeSearch();
    lastFocusedElement = document.activeElement;
    const shell = document.getElementById('modal-shell');
    const dialog = document.getElementById('modal-dialog');
    dialog.className = `modal-dialog ${extraClass}`.trim();
    document.getElementById('modal-content').innerHTML = content;
    shell.classList.add('is-open');
    shell.setAttribute('aria-hidden', 'false');
    syncBodyLock();
    setTimeout(() => dialog.querySelector('[data-close-modal]')?.focus(), 50);
  }

  function closeModal() {
    const shell = document.getElementById('modal-shell');
    shell?.classList.remove('is-open');
    shell?.setAttribute('aria-hidden', 'true');
    syncBodyLock();
  }

  function openQuickView(id) {
    const p = getProduct(id);
    if (!p) return;
    const defaultSize = p.sizes.includes('M') ? 'M' : p.sizes[0];
    openModal(`
      <div class="quick-view-grid" id="quick-view-root" data-product-id="${p.id}" data-selected-color="${escapeHTML(p.colors[0].name)}" data-selected-size="${escapeHTML(defaultSize)}">
        <div class="qv-media">
          <img src="${p.image}" alt="${escapeHTML(p.name)}" id="qv-main-img">
          ${p.badge ? `<span class="product-badge">${escapeHTML(p.badge)}</span>` : ''}
          <div class="qv-thumbs">
            <button type="button" class="is-active" data-qv-image="${p.image}" aria-label="Main product image"><img src="${p.image}" alt=""></button>
            <button type="button" data-qv-image="${p.altImage || p.image}" aria-label="Alternate product view"><img src="${p.altImage || p.image}" alt=""></button>
          </div>
        </div>
        <div class="qv-info">
          <a class="eyebrow-link" href="${`shop.html?category=${encodeURIComponent(p.category)}`}">${escapeHTML(p.category)} · ${escapeHTML(p.collection)}</a>
          <h2 id="modal-title" class="serif-title">${escapeHTML(p.name)}</h2>
          <div class="pdp-rating">${starsMarkup(p.rating)} <span>${p.rating.toFixed(1)} (${p.reviews} reviews)</span></div>
          <p class="pdp-price">${formatLKR(p.price)}</p>
          <p class="pdp-short">${escapeHTML(p.short)}</p>
          <div class="option-group">
            <div class="option-label"><span>Colour</span><strong id="qv-color-label">${escapeHTML(p.colors[0].name)}</strong></div>
            <div class="color-options">
              ${p.colors.map((c, i) => `<button type="button" class="color-swatch ${i === 0 ? 'is-selected' : ''}" style="--swatch:${c.hex}" data-qv-color="${escapeHTML(c.name)}" aria-label="${escapeHTML(c.name)}" aria-pressed="${i === 0}"></button>`).join('')}
            </div>
          </div>
          <div class="option-group">
            <div class="option-label"><span>Size</span><button type="button" class="text-underline-btn" data-open-size-guide>Size guide</button></div>
            <div class="size-options">${p.sizes.map(s => `<button type="button" class="size-btn ${s === defaultSize ? 'is-selected' : ''}" data-qv-size="${escapeHTML(s)}" aria-pressed="${s === defaultSize}">${escapeHTML(s)}</button>`).join('')}</div>
          </div>
          <div class="qv-buy-row">
            <div class="qty-control">
              <button type="button" data-qv-dec aria-label="Decrease quantity">${icon('minus')}</button>
              <span id="qv-qty">1</span>
              <button type="button" data-qv-inc aria-label="Increase quantity">${icon('plus')}</button>
            </div>
            <button type="button" class="btn btn-dark qv-add-btn" data-qv-add="${p.id}"><span>Add to Bag</span>${icon('bag')}</button>
          </div>
          <div class="qv-secondary-actions">
            <button type="button" class="wishlist-pdp-btn ${wishlist.includes(p.id) ? 'is-active' : ''}" data-wishlist="${p.id}">${icon('heart')}<span>${wishlist.includes(p.id) ? 'Saved to Wishlist' : 'Save to Wishlist'}</span></button>
            <a href="product.html?id=${p.id}" class="text-arrow-link">Full details ${icon('arrowRight')}</a>
          </div>
          <div class="qv-perks"><span>${icon('truck')} Islandwide delivery</span><span>${icon('check')} 14-day exchanges</span></div>
        </div>
      </div>
    `, 'modal-quick-view');
  }

  function openSizeGuide() {
    const qvRoot = document.querySelector('#modal-shell.is-open #quick-view-root');
    const returnId = qvRoot ? qvRoot.dataset.productId : '';
    openModal(`
      <div class="info-modal-content">
        <span class="eyebrow">ATELIER FIT NOTES</span>
        <h2 id="modal-title" class="serif-title">Size Guide</h2>
        <p>Our silhouettes are designed in Sri Lankan sizing with generous, considered proportions. If you are between sizes, contact us for personal fitting advice.</p>
        <div class="table-scroll">
          <table class="size-table">
            <thead><tr><th>Size</th><th>Bust (cm / in)</th><th>Waist (cm / in)</th><th>Hip (cm / in)</th></tr></thead>
            <tbody>
              <tr><td>XS</td><td>82 / 32</td><td>64 / 25</td><td>90 / 35.5</td></tr>
              <tr><td>S</td><td>87 / 34</td><td>69 / 27</td><td>95 / 37.5</td></tr>
              <tr><td>M</td><td>92 / 36</td><td>74 / 29</td><td>100 / 39.5</td></tr>
              <tr><td>L</td><td>97 / 38</td><td>79 / 31</td><td>105 / 41.5</td></tr>
              <tr><td>XL</td><td>102 / 40</td><td>84 / 33</td><td>110 / 43.5</td></tr>
            </tbody>
          </table>
        </div>
        <div class="fit-tips"><p><strong>How to measure:</strong> Measure bust at the fullest point, waist at the narrowest point, and hips at the fullest point while keeping the tape level.</p><p>Need bespoke adjustments? <a href="contact.html">Book a fitting</a> at our Colombo showroom.</p></div>
        ${returnId ? `<div style="margin-top:20px;"><button type="button" class="btn btn-outline" data-return-qv="${returnId}">Back to this piece</button></div>` : ''}
      </div>
    `, 'modal-info');
  }

  function openInfoModal(topic) {
    if (topic === 'track') {
      const orders = readStorage(STORAGE_KEYS.orders, []);
      const latest = Array.isArray(orders) && orders.length ? orders[orders.length - 1].id : '';
      openModal(`
        <div class="info-modal-content">
          <span class="eyebrow">ATELIER SERVICE</span>
          <h2 id="modal-title" class="serif-title">Track Your Order</h2>
          <p>Enter your Craft By Meshaa order reference to check its current atelier status on this device.</p>
          <form id="track-order-form" class="track-form">
            <label for="track-order-input">Order number</label>
            <div class="input-action-row"><input id="track-order-input" name="orderId" placeholder="e.g. CBM-2612-4821" value="${latest}" required><button type="submit" class="btn btn-dark">Track</button></div>
          </form>
          <div id="track-result" class="track-result" aria-live="polite"></div>
        </div>
      `, 'modal-info');
      return;
    }
    const topics = {
      shipping: {
        eyebrow: 'DELIVERY', title: 'Shipping & Delivery',
        body: `<p>We offer islandwide courier delivery across Sri Lanka. Standard delivery is LKR 650, and complimentary on orders above LKR 35,000. Express delivery within Colombo is available for LKR 1,500.</p><div class="info-list"><div><strong>Colombo 01–15</strong><span>1–2 business days</span></div><div><strong>Major cities</strong><span>2–3 business days</span></div><div><strong>Islandwide</strong><span>2–4 business days</span></div></div><p>International shipping is quoted individually—email <a href="mailto:hello@craftbymeshaa.com">hello@craftbymeshaa.com</a> with your destination.</p>`
      },
      returns: {
        eyebrow: 'CLIENT CARE', title: 'Returns & Exchanges',
        body: `<p>We accept exchanges and returns of unworn, unwashed pieces with original tags attached within 14 days of delivery.</p><div class="info-list"><div><strong>Size exchange</strong><span>Free exchange for your first size change</span></div><div><strong>Sale or altered pieces</strong><span>Final sale · cannot be exchanged</span></div><div><strong>Made-to-measure</strong><span>Final sale · complimentary fitting adjustments</span></div></div><p>To begin a return, <a href="contact.html">contact our client care team</a> with your order reference and photographs of the piece.</p>`
      },
      privacy: {
        eyebrow: 'YOUR PRIVACY', title: 'Privacy Note',
        body: `<p>This website is a front-end boutique experience. Your shopping bag, wishlist, promo code, and demo orders are stored only in your browser’s localStorage on this device. They are not sent to a server or synced across devices.</p><p>Clearing your browser data will remove saved bags, wishlists, and demo order history. Contact forms display an on-page confirmation and keep submissions only in your browser.</p>`
      },
      terms: {
        eyebrow: 'TERMS', title: 'Boutique Terms',
        body: `<p>Prices are shown in Sri Lankan Rupees (LKR) and include applicable taxes. Product photography represents each design and colour faithfully; natural fabrics such as linen have an inherent, celebrated texture.</p><p>Checkout on this demonstration build uses simulated Cash on Delivery or Bank Transfer confirmation—no card details are collected and no payment is charged.</p>`
      }
    };
    const data = topics[topic] || topics.shipping;
    openModal(`<div class="info-modal-content"><span class="eyebrow">${data.eyebrow}</span><h2 id="modal-title" class="serif-title">${data.title}</h2>${data.body}</div>`, 'modal-info');
  }

  const INSTAGRAM_POSTS = [
    { image: 'assets/images/aurelia-gown.webp', caption: 'Morning light, liquid drape. The Aurelia gown in warm sand.', productId: 'aurelia-draped-gown' },
    { image: 'assets/images/serein-coord.webp', caption: 'Our Serein linen co-ord, photographed in the old city.', productId: 'serein-linen-coord' },
    { image: 'assets/images/atelier-fabric.webp', caption: 'Inside the atelier: rolls of linen, cotton and silk awaiting their pattern.', productId: 'sahara-linen-shirt' },
    { image: 'assets/images/noir-evening-ruins.webp', caption: 'After Dusk — black silhouettes against ancient stone.', productId: 'noir-column-dress' },
    { image: 'assets/images/talise-hoops.webp', caption: 'Small treasures. Freshwater pearls and hammered gold hoops.', productId: 'talise-pearl-hoops' },
    { image: 'assets/images/white-dress-editorial.webp', caption: 'Two silhouettes, one quiet palette. The Everyday Atelier.', productId: 'paloma-asymmetric-midi' }
  ];

  function openInstagramPost(index) {
    const item = INSTAGRAM_POSTS[(index + INSTAGRAM_POSTS.length) % INSTAGRAM_POSTS.length];
    const p = getProduct(item.productId);
    openModal(`
      <div class="insta-modal-grid">
        <img src="${item.image}" alt="${escapeHTML(item.caption)}">
        <div class="insta-modal-info">
          <span class="eyebrow">@CRAFTBYMESHAa · ATELIER DIARY</span>
          <h2 id="modal-title" class="serif-title">From our world</h2>
          <p>${escapeHTML(item.caption)}</p>
          <div class="insta-tagged-product">
            <img src="${p.image}" alt="${escapeHTML(p.name)}">
            <div><strong>${escapeHTML(p.name)}</strong><span>${formatLKR(p.price)}</span></div>
          </div>
          <a href="product.html?id=${p.id}" class="btn btn-dark">Shop this look ${icon('arrowRight')}</a>
          <div class="insta-modal-nav">
            <button type="button" class="icon-btn" data-insta-prev aria-label="Previous post">${icon('chevronLeft')}</button>
            <span>${(index % INSTAGRAM_POSTS.length + INSTAGRAM_POSTS.length) % INSTAGRAM_POSTS.length + 1} / ${INSTAGRAM_POSTS.length}</span>
            <button type="button" class="icon-btn" data-insta-next aria-label="Next post" data-current-index="${index}">${icon('chevronRight')}</button>
          </div>
        </div>
      </div>
    `, 'modal-insta');
    const normalized = ((index % INSTAGRAM_POSTS.length) + INSTAGRAM_POSTS.length) % INSTAGRAM_POSTS.length;
    document.querySelector('[data-insta-prev]').dataset.targetIndex = normalized - 1;
    document.querySelector('[data-insta-next]').dataset.targetIndex = normalized + 1;
  }

  function setupGlobalEvents() {
    document.addEventListener('click', e => {
      const t = e.target;
      const find = selector => t.closest(selector);

      const openCartBtn = find('[data-open-cart]');
      if (openCartBtn) { e.preventDefault(); openCart(); return; }
      if (find('[data-close-cart]')) { e.preventDefault(); closeCart(); if (lastFocusedElement) lastFocusedElement.focus(); return; }
      if (find('[data-open-menu]')) { e.preventDefault(); openMenu(); return; }
      if (find('[data-close-menu]')) { e.preventDefault(); closeMenu(); return; }
      if (find('[data-open-search]')) { e.preventDefault(); openSearch(); return; }
      if (find('[data-close-search]')) { e.preventDefault(); closeSearch(); return; }
      if (find('[data-close-modal]')) { e.preventDefault(); closeModal(); return; }
      if (find('[data-open-size-guide]')) { e.preventDefault(); openSizeGuide(); return; }
      const returnQv = find('[data-return-qv]');
      if (returnQv) { e.preventDefault(); openQuickView(returnQv.dataset.returnQv); return; }

      const infoBtn = find('[data-open-info]');
      if (infoBtn) { e.preventDefault(); openInfoModal(infoBtn.dataset.openInfo); return; }

      const wishBtn = find('[data-wishlist]');
      if (wishBtn) {
        e.preventDefault();
        toggleWishlist(wishBtn.dataset.wishlist);
        const label = wishBtn.querySelector('span');
        if (label) label.textContent = wishlist.includes(wishBtn.dataset.wishlist) ? 'Saved to Wishlist' : 'Save to Wishlist';
        return;
      }

      const addBtn = find('[data-add-cart]');
      if (addBtn) {
        e.preventDefault();
        addToCart(addBtn.dataset.addCart);
        addBtn.classList.add('is-added');
        const span = addBtn.querySelector('span');
        if (span) {
          const old = span.textContent;
          span.textContent = 'Added ✓';
          setTimeout(() => { span.textContent = old; addBtn.classList.remove('is-added'); }, 1400);
        }
        return;
      }

      const qvBtn = find('[data-quick-view]');
      if (qvBtn) { e.preventDefault(); openQuickView(qvBtn.dataset.quickView); return; }

      const inc = find('[data-cart-inc]');
      if (inc) { const i = Number(inc.dataset.cartInc); if (cart[i]) { cart[i].qty = Math.min(10, cart[i].qty + 1); persistCart(); } return; }
      const dec = find('[data-cart-dec]');
      if (dec) { const i = Number(dec.dataset.cartDec); if (cart[i]) { cart[i].qty -= 1; if (cart[i].qty <= 0) cart.splice(i, 1); persistCart(); } return; }
      const remove = find('[data-cart-remove]');
      if (remove) { cart.splice(Number(remove.dataset.cartRemove), 1); persistCart(); return; }
      if (find('[data-remove-promo]')) {
        promoCode = '';
        try { localStorage.removeItem(STORAGE_KEYS.promo); } catch (err) {}
        syncCommerceUI();
        return;
      }

      const menuAcc = find('[data-menu-accordion]');
      if (menuAcc) {
        const panel = menuAcc.nextElementSibling;
        const open = menuAcc.getAttribute('aria-expanded') === 'true';
        menuAcc.setAttribute('aria-expanded', String(!open));
        menuAcc.innerHTML = `${open ? 'Categories' : 'Categories'} ${icon(open ? 'plus' : 'minus')}`;
        panel.hidden = open;
        return;
      }

      const suggestion = find('[data-search-suggestion]');
      if (suggestion) {
        const input = document.getElementById('global-search-input');
        input.value = suggestion.dataset.searchSuggestion;
        renderSearchResults(input.value);
        input.focus();
        return;
      }

      const qvImgBtn = find('[data-qv-image]');
      if (qvImgBtn) {
        document.getElementById('qv-main-img').src = qvImgBtn.dataset.qvImage;
        qvImgBtn.parentElement.querySelectorAll('button').forEach(b => b.classList.toggle('is-active', b === qvImgBtn));
        return;
      }

      const qvColor = find('[data-qv-color]');
      if (qvColor) {
        const root = document.getElementById('quick-view-root');
        root.dataset.selectedColor = qvColor.dataset.qvColor;
        document.getElementById('qv-color-label').textContent = qvColor.dataset.qvColor;
        root.querySelectorAll('[data-qv-color]').forEach(b => { b.classList.toggle('is-selected', b === qvColor); b.setAttribute('aria-pressed', String(b === qvColor)); });
        return;
      }

      const qvSize = find('[data-qv-size]');
      if (qvSize) {
        const root = document.getElementById('quick-view-root');
        root.dataset.selectedSize = qvSize.dataset.qvSize;
        root.querySelectorAll('[data-qv-size]').forEach(b => { b.classList.toggle('is-selected', b === qvSize); b.setAttribute('aria-pressed', String(b === qvSize)); });
        return;
      }

      if (find('[data-qv-dec]')) {
        const el = document.getElementById('qv-qty');
        el.textContent = Math.max(1, Number(el.textContent) - 1);
        return;
      }
      if (find('[data-qv-inc]')) {
        const el = document.getElementById('qv-qty');
        el.textContent = Math.min(10, Number(el.textContent) + 1);
        return;
      }
      const qvAdd = find('[data-qv-add]');
      if (qvAdd) {
        const root = document.getElementById('quick-view-root');
        addToCart(qvAdd.dataset.qvAdd, root.dataset.selectedSize, root.dataset.selectedColor, Number(document.getElementById('qv-qty').textContent), true);
        return;
      }

      const instaPrev = find('[data-insta-prev]');
      if (instaPrev) { openInstagramPost(Number(instaPrev.dataset.targetIndex)); return; }
      const instaNext = find('[data-insta-next]');
      if (instaNext) { openInstagramPost(Number(instaNext.dataset.targetIndex)); return; }

      const instaTrigger = find('[data-insta-index]');
      if (instaTrigger) { e.preventDefault(); openInstagramPost(Number(instaTrigger.dataset.instaIndex)); return; }

      // Smooth curtain transition for internal HTML pages
      const link = find('a[href]');
      if (link && shouldTransition(link, e)) {
        e.preventDefault();
        closeCart(); closeMenu(); closeSearch(); closeModal();
        navigateWithTransition(link.href);
      }
    });

    document.addEventListener('submit', e => {
      const form = e.target;
      if (form.id === 'cart-promo-form') {
        e.preventDefault();
        const value = new FormData(form).get('promo').toString().trim().toUpperCase();
        promoCode = value;
        if (value === 'MESHA10') writeStorage(STORAGE_KEYS.promo, value);
        else if (!value) { promoCode = ''; try { localStorage.removeItem(STORAGE_KEYS.promo); } catch (err) {} }
        else { writeStorage(STORAGE_KEYS.promo, value); }
        syncCommerceUI();
        if (value && value !== 'MESHA10') showToast('That promo code is not recognised', 'info');
        return;
      }

      if (form.id === 'search-main-form') {
        e.preventDefault();
        const q = document.getElementById('global-search-input').value.trim();
        closeSearch();
        navigateWithTransition(`shop.html${q ? `?q=${encodeURIComponent(q)}` : ''}`);
        return;
      }

      if (form.matches('[data-newsletter-form]')) {
        e.preventDefault();
        const input = form.querySelector('input[type="email"]');
        const feedback = form.querySelector('.form-feedback');
        if (!input.value.trim() || !input.checkValidity()) {
          input.setAttribute('aria-invalid', 'true');
          if (feedback) { feedback.textContent = 'Please enter a valid email address.'; feedback.className = 'form-feedback error'; }
          input.focus();
          return;
        }
        input.removeAttribute('aria-invalid');
        const list = readStorage(STORAGE_KEYS.newsletter, []);
        const emails = Array.isArray(list) ? list : [];
        if (!emails.includes(input.value.trim().toLowerCase())) emails.push(input.value.trim().toLowerCase());
        writeStorage(STORAGE_KEYS.newsletter, emails);
        input.value = '';
        if (feedback) { feedback.textContent = 'Welcome to the Atelier Letters. Watch your inbox for our next dispatch.'; feedback.className = 'form-feedback success'; }
        showToast('You are subscribed to Atelier Letters', 'check');
        return;
      }

      if (form.id === 'track-order-form') {
        e.preventDefault();
        const value = new FormData(form).get('orderId').toString().trim().toUpperCase();
        const orders = readStorage(STORAGE_KEYS.orders, []);
        const order = (Array.isArray(orders) ? orders : []).find(o => String(o.id).toUpperCase() === value);
        const result = document.getElementById('track-result');
        result.innerHTML = order ? `
          <div class="order-track-card">
            <div class="order-status-pill"><span></span>${escapeHTML(order.status || 'Confirmed')}</div>
            <h3>Order ${escapeHTML(order.id)}</h3>
            <p>Placed ${new Date(order.date).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })} · ${order.items.reduce((s, i) => s + i.qty, 0)} piece(s)</p>
            <div class="track-timeline"><div class="done">${icon('check')}<span>Order confirmed</span></div><div class="active">${icon('sparkle')}<span>Atelier preparation</span></div><div>${icon('truck')}<span>On its way</span></div></div>
            <p class="track-total">Order total: <strong>${formatLKR(order.totals.total)}</strong></p>
          </div>` : `<p class="field-note error">We could not find an order with reference “${escapeHTML(value)}” saved on this browser. Please check your confirmation reference.</p>`;
      }
    });

    document.addEventListener('keydown', e => {
      if (e.key === 'Escape') {
        if (document.getElementById('modal-shell')?.classList.contains('is-open')) closeModal();
        else if (document.getElementById('cart-drawer')?.classList.contains('is-open')) closeCart();
        else if (document.getElementById('search-overlay')?.classList.contains('is-open')) closeSearch();
        else if (document.getElementById('mobile-menu')?.classList.contains('is-open')) closeMenu();
      }
      if (e.key === 'Tab') trapFocus(e);
    });

    window.addEventListener('storage', () => {
      cart = readStorage(STORAGE_KEYS.cart, []) || [];
      wishlist = readStorage(STORAGE_KEYS.wishlist, []) || [];
      syncCommerceUI();
    });

    const searchInput = document.getElementById('global-search-input');
    if (searchInput) searchInput.addEventListener('input', () => renderSearchResults(searchInput.value));

    // Previews swap gently as mobile links receive focus
    const previewMap = [
      ['shop.html', 'assets/images/serein-coord.webp'],
      ['newest', 'assets/images/aurelia-gown.webp'],
      ['collections.html', 'assets/images/noir-evening-ruins.webp'],
      ['about.html', 'assets/images/atelier-sewing.webp'],
      ['contact.html', 'assets/images/atelier-fabric.webp']
    ];
    document.querySelectorAll('.mobile-nav-links a').forEach(link => {
      link.addEventListener('mouseenter', () => {
        const match = previewMap.find(([key]) => link.getAttribute('href').includes(key));
        const img = document.getElementById('mobile-menu-preview');
        if (match && img) img.src = match[1];
      });
    });
  }

  function trapFocus(e) {
    const container = document.querySelector('.modal-shell.is-open .modal-dialog, .cart-drawer.is-open, .search-overlay.is-open, .mobile-menu.is-open');
    if (!container) return;
    const focusables = [...container.querySelectorAll('a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])')].filter(el => el.offsetParent !== null);
    if (!focusables.length) return;
    const first = focusables[0];
    const last = focusables[focusables.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  }

  function shouldTransition(link, e) {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return false;
    if (link.target && link.target !== '_self') return false;
    if (link.hasAttribute('download')) return false;
    const raw = link.getAttribute('href');
    if (!raw || raw.startsWith('mailto:') || raw.startsWith('tel:') || raw.startsWith('javascript:')) return false;
    const url = new URL(link.href, window.location.href);
    if (url.origin !== window.location.origin) return false;
    const samePage = url.pathname === window.location.pathname && url.search === window.location.search;
    if (samePage && url.hash) return false;
    return true;
  }

  function navigateWithTransition(url) {
    document.body.classList.add('is-leaving');
    setTimeout(() => { window.location.href = url; }, 390);
  }

  function injectPreloader() {
    const el = document.createElement('div');
    el.className = 'preloader';
    el.id = 'preloader';
    el.setAttribute('aria-hidden', 'true');
    el.innerHTML = `
      <div class="preloader-inner">
        <div class="preloader-monogram"><svg viewBox="0 0 120 120" fill="none" aria-hidden="true"><circle cx="60" cy="60" r="54" class="mono-circle"/><path d="M52 46c-3.5-3.5-8-5-13-5-11 0-19 8.5-19 20s8 20 19 20c5 0 9.5-1.5 13-5M61 82V44l13 20 13-20v38" class="mono-letter"/></svg></div>
        <p class="preloader-wordmark">CRAFT BY <span>MESHAa</span></p>
        <div class="preloader-bar"><span id="preloader-bar-fill"></span></div>
        <p class="preloader-counter"><span id="preloader-count">00</span> — ATELIER</p>
      </div>
      <div class="preloader-curtain-bottom"></div>`;
    document.body.prepend(el);
    document.body.classList.add('is-loading');

    let seen = false;
    try { seen = sessionStorage.getItem('cbm_intro_seen') === '1'; sessionStorage.setItem('cbm_intro_seen', '1'); } catch (err) {}
    const duration = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 150 : (seen ? 620 : 1200);
    const start = performance.now();
    let finished = false;

    function finish() {
      if (finished) return;
      finished = true;
      el.classList.add('is-finished');
      document.body.classList.remove('is-loading');
      document.body.classList.add('intro-complete');
      setTimeout(() => el.remove(), 700);
    }

    el.addEventListener('click', finish);
    function tick(now) {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      const count = Math.round(eased * 100);
      const countEl = document.getElementById('preloader-count');
      const barEl = document.getElementById('preloader-bar-fill');
      if (countEl) countEl.textContent = String(count).padStart(2, '0');
      if (barEl) barEl.style.transform = `scaleX(${eased})`;
      if (t < 1) requestAnimationFrame(tick);
      else setTimeout(finish, 80);
    }
    requestAnimationFrame(tick);
    setTimeout(finish, 1400); // hard ceiling for non-modal intro
  }

  function setupScrollEffects() {
    const bar = document.getElementById('scroll-progress-bar');
    const header = document.getElementById('main-header');
    let ticking = false;

    function updateScroll() {
      ticking = false;
      const y = window.scrollY;
      if (header) header.classList.toggle('is-scrolled', y > 24);
      if (bar) {
        const max = document.documentElement.scrollHeight - window.innerHeight;
        bar.style.transform = `scaleX(${max > 0 ? Math.min(1, y / max) : 0})`;
      }
      if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches && window.innerWidth >= 768) {
        document.querySelectorAll('[data-parallax]').forEach(el => {
          const rect = el.getBoundingClientRect();
          if (rect.bottom < -150 || rect.top > window.innerHeight + 150) return;
          const speed = Number(el.dataset.parallax) || 0.06;
          const offset = (rect.top + rect.height / 2 - window.innerHeight / 2) * -speed;
          el.style.transform = `translate3d(0, ${offset.toFixed(1)}px, 0)`;
        });
      }
    }

    window.addEventListener('scroll', () => {
      if (!ticking) { ticking = true; requestAnimationFrame(updateScroll); }
    }, { passive: true });
    updateScroll();

    const revealItems = [...document.querySelectorAll('.reveal, .reveal-blur, .stagger-group')].filter(el => !el.dataset.revealBound);
    revealItems.forEach(el => el.dataset.revealBound = '1');
    if ('IntersectionObserver' in window) {
      const observer = new IntersectionObserver(entries => {
        entries.forEach(entry => {
          if (entry.isIntersecting) {
            entry.target.classList.add('in-view');
            observer.unobserve(entry.target);
          }
        });
      }, { threshold: 0.06, rootMargin: '0px 0px -30px 0px' });
      revealItems.forEach(el => observer.observe(el));
    } else {
      revealItems.forEach(el => el.classList.add('in-view'));
    }
    setTimeout(() => revealItems.forEach(el => el.classList.add('in-view')), 3200);

    // Custom "View" cursor tag on fine-pointer devices
    if (window.matchMedia('(pointer: fine)').matches && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      let label = document.querySelector('.cursor-follow-label');
      if (!label) {
        label = document.createElement('div');
        label.className = 'cursor-follow-label';
        label.textContent = 'VIEW';
        document.body.appendChild(label);
      }
      document.querySelectorAll('[data-cursor-label]').forEach(target => {
        target.addEventListener('pointerenter', () => label.classList.add('is-active'));
        target.addEventListener('pointerleave', () => label.classList.remove('is-active'));
        target.addEventListener('pointermove', ev => {
          label.style.transform = `translate3d(${ev.clientX + 18}px, ${ev.clientY + 18}px, 0)`;
        });
      });
    }
  }

  function setupHomePage() {
    const newGrid = document.getElementById('new-arrivals-grid');
    if (newGrid) {
      newGrid.innerHTML = PRODUCTS.filter(p => p.newArrival).slice(0, 4).map(p => productCardHTML(p, { className: 'reveal' })).join('');
    }

    const bestGrid = document.getElementById('best-sellers-grid');
    function renderBest(filter = 'All') {
      if (!bestGrid) return;
      const list = PRODUCTS.filter(p => p.bestSeller && (filter === 'All' || p.category === filter));
      bestGrid.innerHTML = list.slice(0, 4).map(p => productCardHTML(p, { className: 'reveal in-view' })).join('');
    }
    renderBest();
    document.querySelectorAll('[data-best-filter]').forEach(btn => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('[data-best-filter]').forEach(b => { b.classList.toggle('is-active', b === btn); b.setAttribute('aria-selected', String(b === btn)); });
        renderBest(btn.dataset.bestFilter);
      });
    });

    // Review carousel
    const track = document.getElementById('reviews-track');
    const dots = document.getElementById('review-dots');
    if (track && dots) {
      track.innerHTML = REVIEWS.map(r => `
        <article class="review-slide">
          <div class="review-quote-mark">“</div>
          ${starsMarkup(r.rating)}
          <blockquote>${escapeHTML(r.text)}</blockquote>
          <div class="review-author">
            <div class="review-avatar">${escapeHTML(r.name.split(' ').map(n => n[0]).join('').slice(0, 2))}</div>
            <div><strong>${escapeHTML(r.name)}</strong><span>${escapeHTML(r.city)} · Verified client</span></div>
          </div>
          <p class="review-product">Purchased: ${escapeHTML(r.product)} · ${escapeHTML(r.date)}</p>
        </article>`).join('');
      let index = 0;
      let autoTimer;
      function visibleCount() { return window.innerWidth < 680 ? 1 : window.innerWidth < 1060 ? 2 : 3; }
      function maxIndex() { return Math.max(0, REVIEWS.length - visibleCount()); }
      function renderDots() {
        dots.innerHTML = Array.from({ length: maxIndex() + 1 }, (_, i) => `<button type="button" data-review-dot="${i}" class="${i === index ? 'is-active' : ''}" aria-label="Go to review group ${i + 1}" aria-current="${i === index}"></button>`).join('');
      }
      function goTo(next) {
        const max = maxIndex();
        index = next > max ? 0 : next < 0 ? max : next;
        const card = track.querySelector('.review-slide');
        const gap = parseFloat(getComputedStyle(track).gap) || 24;
        if (card) track.style.transform = `translate3d(-${index * (card.getBoundingClientRect().width + gap)}px, 0, 0)`;
        renderDots();
      }
      function restartAuto() {
        clearInterval(autoTimer);
        if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) autoTimer = setInterval(() => goTo(index + 1), 6500);
      }
      document.querySelector('[data-review-prev]')?.addEventListener('click', () => { goTo(index - 1); restartAuto(); });
      document.querySelector('[data-review-next]')?.addEventListener('click', () => { goTo(index + 1); restartAuto(); });
      dots.addEventListener('click', e => {
        const b = e.target.closest('[data-review-dot]');
        if (b) { goTo(Number(b.dataset.reviewDot)); restartAuto(); }
      });
      window.addEventListener('resize', () => goTo(Math.min(index, maxIndex())));
      const viewport = track.parentElement;
      viewport.addEventListener('mouseenter', () => clearInterval(autoTimer));
      viewport.addEventListener('mouseleave', restartAuto);
      goTo(0);
      restartAuto();
    }

    // Homepage contact / fitting form
    const fittingForm = document.getElementById('home-contact-form');
    if (fittingForm) {
      fittingForm.addEventListener('submit', e => {
        e.preventDefault();
        const feedback = document.getElementById('home-contact-feedback');
        if (!fittingForm.checkValidity()) {
          fittingForm.reportValidity();
          if (feedback) { feedback.textContent = 'Please complete your name, a valid email, and a short note.'; feedback.className = 'form-feedback error'; }
          return;
        }
        const data = Object.fromEntries(new FormData(fittingForm).entries());
        const inquiries = readStorage(STORAGE_KEYS.inquiries, []) || [];
        inquiries.push({ ...data, date: new Date().toISOString() });
        writeStorage(STORAGE_KEYS.inquiries, inquiries);
        fittingForm.reset();
        if (feedback) { feedback.textContent = 'Thank you. Our atelier concierge will be in touch within one business day to confirm your request.'; feedback.className = 'form-feedback success'; }
        showToast('Your atelier enquiry has been received', 'check');
      });
    }

    // Hero subtle pointer depth
    const heroVisual = document.querySelector('.hero-visual');
    if (heroVisual && window.matchMedia('(pointer: fine)').matches && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      heroVisual.addEventListener('pointermove', e => {
        const rect = heroVisual.getBoundingClientRect();
        const x = ((e.clientX - rect.left) / rect.width - 0.5) * 12;
        const y = ((e.clientY - rect.top) / rect.height - 0.5) * 12;
        heroVisual.style.setProperty('--mx', `${x}px`);
        heroVisual.style.setProperty('--my', `${y}px`);
      });
      heroVisual.addEventListener('pointerleave', () => {
        heroVisual.style.setProperty('--mx', '0px');
        heroVisual.style.setProperty('--my', '0px');
      });
    }
  }

  function setupShopPage() {
    const grid = document.getElementById('shop-grid');
    if (!grid) return;
    const params = new URLSearchParams(window.location.search);
    const categories = ['All', ...new Set(PRODUCTS.map(p => p.category))];
    const colors = [
      { label: 'Ivory', hex: '#f4f0e8' }, { label: 'Sand', hex: '#d2c2ad' }, { label: 'Black', hex: '#1f1d1d' },
      { label: 'Champagne', hex: '#b69a7b' }, { label: 'Camel', hex: '#b08d66' }, { label: 'Gold', hex: '#c8a85c' }
    ];
    const initialCat = categories.includes(params.get('category')) ? params.get('category') : 'All';
    const state = {
      category: initialCat,
      collection: params.get('collection') || '',
      q: params.get('q') || '',
      sort: params.get('sort') || 'featured',
      maxPrice: 70000,
      colors: new Set()
    };

    const categoryBar = document.getElementById('shop-category-pills');
    const searchInput = document.getElementById('shop-search-input');
    const sortSelect = document.getElementById('shop-sort-select');
    const range = document.getElementById('price-range');
    const priceOutput = document.getElementById('price-range-output');
    const colorWrap = document.getElementById('shop-color-filters');
    const filterToggle = document.getElementById('mobile-filter-toggle');
    const filterPanel = document.getElementById('shop-filters');

    categoryBar.innerHTML = categories.map(cat => `<button type="button" data-shop-category="${cat}" class="${state.category === cat ? 'is-active' : ''}" aria-pressed="${state.category === cat}">${cat === 'Accessories' ? 'Adornments' : cat} <sup>${cat === 'All' ? PRODUCTS.length : PRODUCTS.filter(p => p.category === cat).length}</sup></button>`).join('');
    colorWrap.innerHTML = colors.map(c => `<button type="button" class="filter-color-btn" data-shop-color="${c.label}" aria-pressed="false"><i style="background:${c.hex}"></i><span>${c.label}</span></button>`).join('');
    searchInput.value = state.q;
    sortSelect.value = state.sort;

    function filteredProducts() {
      let list = PRODUCTS.filter(p => {
        if (state.category !== 'All' && p.category !== state.category) return false;
        if (state.collection && p.collection !== state.collection) return false;
        if (p.price > state.maxPrice) return false;
        if (state.colors.size && ![...state.colors].some(label => p.colors.some(c => c.name.toLowerCase().includes(label.toLowerCase())))) return false;
        if (state.q) {
          const hay = [p.name, p.category, p.collection, p.short, p.description, p.fabric, ...p.colors.map(c => c.name)].join(' ').toLowerCase();
          const terms = state.q.toLowerCase().split(/\s+/).filter(Boolean);
          if (!terms.every(term => hay.includes(term))) return false;
        }
        return true;
      });
      if (state.sort === 'price-asc') list.sort((a, b) => a.price - b.price);
      else if (state.sort === 'price-desc') list.sort((a, b) => b.price - a.price);
      else if (state.sort === 'newest') list.sort((a, b) => Number(b.newArrival) - Number(a.newArrival));
      else if (state.sort === 'bestsellers') list.sort((a, b) => Number(b.bestSeller) - Number(a.bestSeller) || b.reviews - a.reviews);
      else if (state.sort === 'name') list.sort((a, b) => a.name.localeCompare(b.name));
      return list;
    }

    function activeChips() {
      const chips = [];
      if (state.category !== 'All') chips.push({ key: 'category', label: state.category });
      if (state.collection) chips.push({ key: 'collection', label: state.collection });
      if (state.q) chips.push({ key: 'q', label: `“${state.q}”` });
      if (state.maxPrice < 70000) chips.push({ key: 'price', label: `Under ${formatLKR(state.maxPrice)}` });
      state.colors.forEach(c => chips.push({ key: `color:${c}`, label: c }));
      return chips;
    }

    function renderShop() {
      const list = filteredProducts();
      categoryBar.querySelectorAll('[data-shop-category]').forEach(btn => {
        const active = btn.dataset.shopCategory === state.category;
        btn.classList.toggle('is-active', active);
        btn.setAttribute('aria-pressed', String(active));
      });
      colorWrap.querySelectorAll('[data-shop-color]').forEach(btn => {
        const active = state.colors.has(btn.dataset.shopColor);
        btn.classList.toggle('is-active', active);
        btn.setAttribute('aria-pressed', String(active));
      });
      range.value = state.maxPrice;
      priceOutput.textContent = formatLKR(state.maxPrice);
      document.getElementById('shop-result-count').textContent = `${list.length} ${list.length === 1 ? 'piece' : 'pieces'}`;
      const heading = document.getElementById('shop-heading-title');
      heading.textContent = state.collection || (state.category !== 'All' ? (state.category === 'Accessories' ? 'Adornments' : state.category) : 'The Collection');

      const chipHost = document.getElementById('shop-active-chips');
      const chips = activeChips();
      chipHost.innerHTML = chips.map(c => `<button type="button" data-remove-shop-chip="${escapeHTML(c.key)}" class="active-filter-chip">${escapeHTML(c.label)} ${icon('close')}</button>`).join('');
      chipHost.hidden = chips.length === 0;

      grid.innerHTML = list.length ? list.map(p => productCardHTML(p, { className: 'reveal in-view' })).join('') : `
        <div class="shop-empty-state">
          <span class="eyebrow">NO MATCHES</span>
          <h3 class="serif-title">Nothing found for this edit.</h3>
          <p>Try widening your price range or clearing a filter to discover more pieces.</p>
          <button type="button" class="btn btn-dark" data-clear-shop>Clear all filters ${icon('arrowRight')}</button>
        </div>`;

      const next = new URLSearchParams();
      if (state.category !== 'All') next.set('category', state.category);
      if (state.collection) next.set('collection', state.collection);
      if (state.q) next.set('q', state.q);
      if (state.sort !== 'featured') next.set('sort', state.sort);
      const query = next.toString();
      try { history.replaceState({}, '', `${window.location.pathname}${query ? `?${query}` : ''}`); } catch (e) {}
    }

    categoryBar.addEventListener('click', e => {
      const cat = e.target.closest('[data-shop-category]');
      if (cat) { state.category = cat.dataset.shopCategory; renderShop(); }
    });

    document.getElementById('shop-controls').addEventListener('click', e => {
      const cat = e.target.closest('[data-shop-category]');
      if (cat) { state.category = cat.dataset.shopCategory; renderShop(); return; }
      const color = e.target.closest('[data-shop-color]');
      if (color) { const label = color.dataset.shopColor; state.colors.has(label) ? state.colors.delete(label) : state.colors.add(label); renderShop(); return; }
      const chip = e.target.closest('[data-remove-shop-chip]');
      if (chip) {
        const key = chip.dataset.removeShopChip;
        if (key === 'category') state.category = 'All';
        else if (key === 'collection') state.collection = '';
        else if (key === 'q') { state.q = ''; searchInput.value = ''; }
        else if (key === 'price') state.maxPrice = 70000;
        else if (key.startsWith('color:')) state.colors.delete(key.slice(6));
        renderShop();
        return;
      }
      if (e.target.closest('[data-clear-shop]')) {
        Object.assign(state, { category: 'All', collection: '', q: '', sort: 'featured', maxPrice: 70000 });
        state.colors.clear();
        searchInput.value = '';
        sortSelect.value = 'featured';
        renderShop();
      }
    });

    let searchTimer;
    searchInput.addEventListener('input', () => {
      clearTimeout(searchTimer);
      searchTimer = setTimeout(() => { state.q = searchInput.value.trim(); renderShop(); }, 140);
    });
    sortSelect.addEventListener('change', () => { state.sort = sortSelect.value; renderShop(); });
    range.addEventListener('input', () => { state.maxPrice = Number(range.value); renderShop(); });
    filterToggle.addEventListener('click', () => {
      const open = filterPanel.classList.toggle('is-open');
      filterToggle.setAttribute('aria-expanded', String(open));
      filterToggle.innerHTML = `${icon('filter')} ${open ? 'Hide filters' : 'Show filters'}`;
    });
    renderShop();
  }

  function setupProductPage() {
    const host = document.getElementById('product-detail');
    if (!host) return;
    const id = new URLSearchParams(window.location.search).get('id');
    const p = getProduct(id) || getProduct('serein-linen-coord');
    if (!id || !getProduct(id)) {
      host.innerHTML = `
        <div class="pdp-not-found container-narrow text-center">
          <span class="eyebrow">PIECE NOT FOUND</span>
          <h1 class="serif-title">This piece has moved on.</h1>
          <p>It may have left our current edit. Discover the full collection of available pieces below.</p>
          <a href="shop.html" class="btn btn-dark">Explore all pieces ${icon('arrowRight')}</a>
        </div>`;
      return;
    }

    document.title = `${p.name} — Craft By Meshaa`;
    const defaultSize = p.sizes.includes('M') ? 'M' : p.sizes[0];
    let selectedSize = defaultSize;
    let selectedColor = p.colors[0].name;
    let quantity = 1;

    const thumbs = [
      { src: p.image, label: 'Campaign view', detail: false },
      { src: p.altImage || p.image, label: 'Styled view', detail: false },
      { src: p.image, label: 'Detail crop', detail: true }
    ];

    host.innerHTML = `
      <nav class="breadcrumb container-wide" aria-label="Breadcrumb">
        <a href="index.html">Home</a><span>/</span><a href="shop.html">Shop</a><span>/</span><a href="shop.html?category=${encodeURIComponent(p.category)}">${escapeHTML(p.category)}</a><span>/</span><span aria-current="page">${escapeHTML(p.name)}</span>
      </nav>
      <section class="pdp-layout container-wide">
        <div class="pdp-gallery">
          <div class="pdp-main-wrap" id="pdp-main-wrap">
            <img src="${p.image}" alt="${escapeHTML(p.name)}" id="pdp-main-img" class="pdp-main-img" width="1000" height="1400">
            ${p.badge ? `<span class="product-badge">${escapeHTML(p.badge)}</span>` : ''}
            <button type="button" class="pdp-expand icon-btn" id="pdp-expand-btn" aria-label="Expand product image">${icon('expand')}</button>
          </div>
          <div class="pdp-thumbs" role="group" aria-label="Product image views">
            ${thumbs.map((t, i) => `<button type="button" class="pdp-thumb ${i === 0 ? 'is-active' : ''}" data-pdp-thumb="${i}" aria-label="${t.label}" aria-pressed="${i === 0}"><img src="${t.src}" alt="" class="${t.detail ? 'is-crop' : ''}"><span>${t.label}</span></button>`).join('')}
          </div>
        </div>
        <div class="pdp-info-panel">
          <a href="shop.html?collection=${encodeURIComponent(p.collection)}" class="eyebrow-link">${escapeHTML(p.collection)} · ${escapeHTML(p.category)}</a>
          <h1 class="pdp-title serif-title">${escapeHTML(p.name)}</h1>
          <div class="pdp-rating"><a href="#pdp-details">${starsMarkup(p.rating)} <span>${p.rating.toFixed(1)} · ${p.reviews} client reviews</span></a></div>
          <p class="pdp-price">${formatLKR(p.price)}</p>
          <p class="pdp-tax-note">Inclusive of all taxes · LKR pricing</p>
          <p class="pdp-description">${escapeHTML(p.description)}</p>

          <div class="option-group">
            <div class="option-label"><span>Colour</span><strong id="pdp-color-label">${escapeHTML(selectedColor)}</strong></div>
            <div class="color-options">
              ${p.colors.map((c, i) => `<button type="button" class="color-swatch ${i === 0 ? 'is-selected' : ''}" style="--swatch:${c.hex}" data-pdp-color="${escapeHTML(c.name)}" aria-label="${escapeHTML(c.name)}" aria-pressed="${i === 0}"></button>`).join('')}
            </div>
          </div>

          <div class="option-group">
            <div class="option-label"><span>Select size</span><button type="button" class="text-underline-btn" data-open-size-guide>${icon('sparkle')} Size guide</button></div>
            <div class="size-options size-options-pdp">
              ${p.sizes.map(s => `<button type="button" class="size-btn ${s === selectedSize ? 'is-selected' : ''}" data-pdp-size="${escapeHTML(s)}" aria-pressed="${s === selectedSize}">${escapeHTML(s)}</button>`).join('')}
            </div>
          </div>

          <div class="pdp-buy-row">
            <div class="qty-control qty-large">
              <button type="button" id="pdp-qty-dec" aria-label="Decrease quantity">${icon('minus')}</button>
              <span id="pdp-qty-display" aria-live="polite">1</span>
              <button type="button" id="pdp-qty-inc" aria-label="Increase quantity">${icon('plus')}</button>
            </div>
            <button type="button" class="btn btn-dark pdp-add-btn" id="pdp-add-btn"><span>Add to Bag — ${formatLKR(p.price)}</span>${icon('bag')}</button>
            <button type="button" class="pdp-wish-btn wishlist-btn ${wishlist.includes(p.id) ? 'is-active' : ''}" data-wishlist="${p.id}" aria-label="${wishlist.includes(p.id) ? 'Remove from wishlist' : 'Add to wishlist'}" aria-pressed="${wishlist.includes(p.id)}">${icon('heart')}</button>
          </div>

          <div class="pdp-assurances">
            <div>${icon('truck')}<span><strong>Islandwide delivery</strong>Complimentary over LKR 35,000</span></div>
            <div>${icon('sparkle')}<span><strong>Atelier finished</strong>Small-batch quality inspection</span></div>
            <div>${icon('check')}<span><strong>Easy exchanges</strong>First size exchange complimentary</span></div>
          </div>

          <form class="delivery-checker" id="delivery-check-form">
            <label for="delivery-postcode">Check delivery estimate</label>
            <div class="input-action-row"><input type="text" id="delivery-postcode" name="postcode" inputmode="numeric" pattern="[0-9]{5}" maxlength="5" placeholder="Enter 5-digit postal code" required><button type="submit" class="text-button">Check</button></div>
            <p id="delivery-estimate" class="field-note" aria-live="polite"></p>
          </form>

          <div class="pdp-accordions" id="pdp-details">
            <details open><summary>Fabric & Craft ${icon('plus')}</summary><p>${escapeHTML(p.fabric)}</p></details>
            <details><summary>Fit & Measurements ${icon('plus')}</summary><p>${escapeHTML(p.fit)}</p></details>
            <details><summary>Care Instructions ${icon('plus')}</summary><p>${escapeHTML(p.care)}</p></details>
            <details><summary>Delivery & Exchanges ${icon('plus')}</summary><p>Standard delivery takes 2–4 business days across Sri Lanka and is complimentary over LKR 35,000. Unworn pieces with tags may be exchanged or returned within 14 days.</p></details>
          </div>
        </div>
      </section>

      <section class="pdp-craft-note section-pad-sm">
        <div class="container-wide pdp-craft-inner reveal">
          <div>
            <span class="eyebrow">THE MESHAa TOUCH</span>
            <h2 class="serif-title">Made by hands,<br><em>not hurry.</em></h2>
          </div>
          <p>Every ${escapeHTML(p.name)} passes through cutting, draping, and finishing under one Colombo roof. Subtle variations in weave or drape are the signature of craft—not a production line.</p>
          <img src="assets/images/atelier-fabric.webp" alt="Natural fabric rolls in our atelier" loading="lazy">
        </div>
      </section>

      <section class="related-section section-pad">
        <div class="container-wide">
          <div class="section-heading-row reveal">
            <div><span class="eyebrow">COMPLETE THE WARDROBE</span><h2 class="serif-title">You may also love</h2></div>
            <a href="shop.html?category=${encodeURIComponent(p.category)}" class="text-arrow-link">More ${escapeHTML(p.category)} ${icon('arrowRight')}</a>
          </div>
          <div class="product-grid four-col" id="related-products-grid"></div>
        </div>
      </section>
    `;

    const related = PRODUCTS.filter(item => item.id !== p.id && (item.category === p.category || item.collection === p.collection)).slice(0, 4);
    document.getElementById('related-products-grid').innerHTML = related.map(item => productCardHTML(item, { className: 'reveal in-view' })).join('');

    const mainImg = document.getElementById('pdp-main-img');
    host.querySelectorAll('[data-pdp-thumb]').forEach(btn => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.dataset.pdpThumb);
        const view = thumbs[idx];
        mainImg.src = view.src;
        mainImg.classList.toggle('is-detail-crop', view.detail);
        host.querySelectorAll('[data-pdp-thumb]').forEach(b => { b.classList.toggle('is-active', b === btn); b.setAttribute('aria-pressed', String(b === btn)); });
      });
    });

    host.querySelectorAll('[data-pdp-color]').forEach(btn => {
      btn.addEventListener('click', () => {
        selectedColor = btn.dataset.pdpColor;
        document.getElementById('pdp-color-label').textContent = selectedColor;
        host.querySelectorAll('[data-pdp-color]').forEach(b => { b.classList.toggle('is-selected', b === btn); b.setAttribute('aria-pressed', String(b === btn)); });
      });
    });

    host.querySelectorAll('[data-pdp-size]').forEach(btn => {
      btn.addEventListener('click', () => {
        selectedSize = btn.dataset.pdpSize;
        host.querySelectorAll('[data-pdp-size]').forEach(b => { b.classList.toggle('is-selected', b === btn); b.setAttribute('aria-pressed', String(b === btn)); });
      });
    });

    function updateQty(delta) {
      quantity = Math.min(10, Math.max(1, quantity + delta));
      document.getElementById('pdp-qty-display').textContent = quantity;
      document.getElementById('pdp-add-btn').querySelector('span').textContent = `Add to Bag — ${formatLKR(p.price * quantity)}`;
    }
    document.getElementById('pdp-qty-dec').addEventListener('click', () => updateQty(-1));
    document.getElementById('pdp-qty-inc').addEventListener('click', () => updateQty(1));
    document.getElementById('pdp-add-btn').addEventListener('click', () => addToCart(p.id, selectedSize, selectedColor, quantity, true));

    document.getElementById('pdp-expand-btn').addEventListener('click', () => {
      openModal(`<div class="image-lightbox-content"><h2 id="modal-title" class="sr-only">${escapeHTML(p.name)} image</h2><img src="${mainImg.src}" alt="${escapeHTML(p.name)}"></div>`, 'modal-lightbox');
    });

    const mainWrap = document.getElementById('pdp-main-wrap');
    if (window.matchMedia('(pointer: fine)').matches && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      mainWrap.addEventListener('pointermove', e => {
        if (mainImg.classList.contains('is-detail-crop')) return;
        const r = mainWrap.getBoundingClientRect();
        mainImg.style.transformOrigin = `${((e.clientX - r.left) / r.width) * 100}% ${((e.clientY - r.top) / r.height) * 100}%`;
        mainImg.classList.add('is-hover-zoom');
      });
      mainWrap.addEventListener('pointerleave', () => mainImg.classList.remove('is-hover-zoom'));
    }

    document.getElementById('delivery-check-form').addEventListener('submit', e => {
      e.preventDefault();
      const input = document.getElementById('delivery-postcode');
      const out = document.getElementById('delivery-estimate');
      if (!/^\d{5}$/.test(input.value.trim())) {
        out.textContent = 'Please enter a valid 5-digit Sri Lankan postal code.';
        out.className = 'field-note error';
        return;
      }
      const code = Number(input.value.trim());
      out.textContent = code >= 100 && code <= 1500 ? 'Colombo express delivery available in 1–2 business days (LKR 1,500) or free standard delivery over LKR 35,000.' : 'Estimated standard delivery to your postal area: 2–4 business days. Complimentary over LKR 35,000.';
      out.className = 'field-note success';
    });
  }

  function setupWishlistPage() {
    if (document.body.dataset.page !== 'wishlist') return;
    refreshWishlistPage();
  }

  function refreshWishlistPage() {
    const grid = document.getElementById('wishlist-grid');
    const subtitle = document.getElementById('wishlist-subtitle');
    if (!grid) return;
    const items = wishlist.map(getProduct).filter(Boolean);
    if (subtitle) subtitle.textContent = items.length ? `${items.length} ${items.length === 1 ? 'piece' : 'pieces'} saved for later. Stored in this browser for your next visit.` : 'Keep your favourite silhouettes close. Wishlist pieces are saved in this browser.';
    grid.innerHTML = items.length ? items.map(p => productCardHTML(p, { className: 'reveal in-view' })).join('') : `
      <div class="wishlist-empty">
        <div class="cart-empty-icon">${icon('heart')}</div>
        <h2 class="serif-title">Nothing saved just yet.</h2>
        <p>Tap the heart on any piece to keep it here for later.</p>
        <a href="shop.html" class="btn btn-dark">Discover the collection ${icon('arrowRight')}</a>
      </div>`;
  }

  function setupCheckoutPage() {
    if (document.body.dataset.page !== 'checkout') return;
    refreshCheckoutSummary();

    const promoBtn = document.getElementById('checkout-promo-btn');
    if (promoBtn) {
      promoBtn.addEventListener('click', () => {
        const input = document.getElementById('checkout-promo-input');
        const feedback = document.getElementById('checkout-promo-feedback');
        const value = input.value.trim().toUpperCase();
        if (value === 'MESHA10') {
          promoCode = value;
          writeStorage(STORAGE_KEYS.promo, value);
          feedback.textContent = 'MESHA10 applied — 10% atelier offer added.';
          feedback.className = 'field-note success';
          refreshCheckoutSummary();
        } else {
          feedback.textContent = value ? 'Invalid code. Try MESHA10 for 10% off.' : 'Please enter a promo code.';
          feedback.className = 'field-note error';
        }
      });
    }

    document.querySelectorAll('input[name="deliveryMethod"]').forEach(radio => radio.addEventListener('change', refreshCheckoutSummary));
    document.querySelectorAll('input[name="paymentMethod"]').forEach(radio => {
      radio.addEventListener('change', () => {
        const bankBox = document.getElementById('bank-transfer-details');
        if (bankBox) bankBox.hidden = document.querySelector('input[name="paymentMethod"]:checked')?.value !== 'Bank Transfer';
      });
    });

    const form = document.getElementById('checkout-form');
    if (!form) return;
    form.addEventListener('submit', e => {
      e.preventDefault();
      if (!cart.length) {
        showToast('Your bag is empty—add a piece before checking out', 'bag');
        return;
      }
      if (!form.checkValidity()) {
        form.reportValidity();
        const terms = document.getElementById('checkout-terms');
        if (!terms.checked) {
          const msg = document.getElementById('checkout-feedback');
          msg.textContent = 'Please confirm the order and exchange terms before placing your order.';
          msg.className = 'form-feedback error';
        }
        return;
      }
      const data = Object.fromEntries(new FormData(form).entries());
      const subtotal = cartSubtotal();
      const discount = cartDiscount(subtotal);
      const shipping = data.deliveryMethod === 'Express' ? (subtotal ? EXPRESS_SHIPPING : 0) : standardShipping(subtotal);
      const total = subtotal - discount + shipping;
      const btn = document.getElementById('place-order-btn');
      btn.disabled = true;
      btn.classList.add('is-loading');
      btn.querySelector('span').textContent = 'Confirming your order…';

      setTimeout(() => {
        const now = new Date();
        const orderId = `CBM-${String(now.getFullYear()).slice(2)}${String(now.getMonth() + 1).padStart(2, '0')}-${Math.floor(1000 + Math.random() * 9000)}`;
        const order = {
          id: orderId,
          date: now.toISOString(),
          customer: { name: data.fullName, email: data.email, phone: data.phone, address: data.address, city: data.city },
          deliveryMethod: data.deliveryMethod,
          paymentMethod: data.paymentMethod,
          notes: data.notes || '',
          items: cart.map(item => ({ ...item, name: getProduct(item.id)?.name, price: getProduct(item.id)?.price || 0 })),
          totals: { subtotal, discount, shipping, total },
          status: 'Confirmed'
        };
        const orders = readStorage(STORAGE_KEYS.orders, []) || [];
        orders.push(order);
        writeStorage(STORAGE_KEYS.orders, orders);
        cart = [];
        promoCode = '';
        try { localStorage.removeItem(STORAGE_KEYS.promo); localStorage.removeItem(STORAGE_KEYS.cart); } catch (err) {}
        syncCommerceUI();

        document.getElementById('checkout-root').innerHTML = `
          <section class="order-confirmation container-narrow">
            <div class="confirmation-seal">${icon('check')}</div>
            <span class="eyebrow">ORDER CONFIRMED</span>
            <h1 class="serif-title">Thank you, ${escapeHTML(order.customer.name.split(' ')[0])}.</h1>
            <p>Your order <strong>${escapeHTML(order.id)}</strong> is now with our Colombo atelier. A confirmation summary for ${escapeHTML(order.customer.email)} has been recorded for this demonstration.</p>
            <div class="confirmation-summary">
              <div><span>Order reference</span><strong>${escapeHTML(order.id)}</strong></div>
              <div><span>Payment method</span><strong>${escapeHTML(order.paymentMethod)}</strong></div>
              <div><span>Delivery method</span><strong>${escapeHTML(order.deliveryMethod)} · ${escapeHTML(order.customer.city)}</strong></div>
              ${order.paymentMethod === 'Bank Transfer' ? '<div class="bank-box"><span>Demo bank details</span><p>NDB Bank · Craft By Meshaa (Pvt) Ltd · Account 0042 881 993<br>Please use your order reference as the payment slip reference.</p></div>' : ''}
              <div class="confirmation-items">${order.items.map(i => `<div><span>${escapeHTML(i.name)} (${escapeHTML(i.size)}) × ${i.qty}</span><strong>${formatLKR(i.price * i.qty)}</strong></div>`).join('')}</div>
              <div class="confirmation-total"><span>Total${order.paymentMethod === 'Cash on Delivery' ? ' payable on delivery' : ''}</span><strong>${formatLKR(order.totals.total)}</strong></div>
            </div>
            <p class="confirmation-disclaimer">Demo checkout: no payment was charged and no personal information was transmitted. Your order reference is saved locally in this browser.</p>
            <div class="confirmation-actions">
              <a href="shop.html" class="btn btn-dark">Continue shopping ${icon('arrowRight')}</a>
              <button type="button" class="btn btn-outline" data-open-info="track">Track this order</button>
            </div>
          </section>`;
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }, 750);
    });
  }

  function refreshCheckoutSummary() {
    const host = document.getElementById('checkout-summary-items');
    const formWrap = document.getElementById('checkout-form-wrap');
    const emptyWrap = document.getElementById('checkout-empty');
    if (!host || !formWrap || !emptyWrap) return;
    if (!cart.length) {
      formWrap.hidden = true;
      emptyWrap.hidden = false;
      host.innerHTML = '';
      return;
    }
    formWrap.hidden = false;
    emptyWrap.hidden = true;
    host.innerHTML = cart.map(item => {
      const p = getProduct(item.id);
      return `<div class="summary-item"><div class="summary-img-wrap"><img src="${p.image}" alt="${escapeHTML(p.name)}"><span>${item.qty}</span></div><div><strong>${escapeHTML(p.name)}</strong><small>${escapeHTML(item.color)} · Size ${escapeHTML(item.size)}</small></div><b>${formatLKR(p.price * item.qty)}</b></div>`;
    }).join('');
    const subtotal = cartSubtotal();
    const discount = cartDiscount(subtotal);
    const deliveryMethod = document.querySelector('input[name="deliveryMethod"]:checked')?.value || 'Standard';
    const shipping = deliveryMethod === 'Express' ? EXPRESS_SHIPPING : standardShipping(subtotal);
    document.getElementById('summary-subtotal').textContent = formatLKR(subtotal);
    document.getElementById('summary-discount-row').hidden = !discount;
    document.getElementById('summary-discount').textContent = '−' + formatLKR(discount);
    document.getElementById('summary-shipping').textContent = shipping === 0 ? 'Complimentary' : formatLKR(shipping);
    document.getElementById('summary-total').textContent = formatLKR(subtotal - discount + shipping);
    const placeBtn = document.getElementById('place-order-btn');
    if (placeBtn && !placeBtn.disabled) placeBtn.querySelector('span').textContent = `Place Order · ${formatLKR(subtotal - discount + shipping)}`;
  }

  function setupContactPage() {
    const form = document.getElementById('contact-page-form');
    if (!form) return;
    form.addEventListener('submit', e => {
      e.preventDefault();
      const feedback = document.getElementById('contact-page-feedback');
      if (!form.checkValidity()) { form.reportValidity(); return; }
      const data = Object.fromEntries(new FormData(form).entries());
      const inquiries = readStorage(STORAGE_KEYS.inquiries, []) || [];
      const ref = 'ENQ-' + Math.floor(10000 + Math.random() * 89999);
      inquiries.push({ ...data, ref, date: new Date().toISOString() });
      writeStorage(STORAGE_KEYS.inquiries, inquiries);
      form.reset();
      feedback.innerHTML = `<strong>Thank you — your message is with our concierge.</strong><br>Reference ${ref}. We typically reply within one business day (this demonstration stores enquiries locally).`;
      feedback.className = 'form-feedback success contact-success-box';
    });
  }

  function init() {
    injectPreloader();
    renderHeader();
    renderFooter();
    renderOverlays();
    setupGlobalEvents();

    const page = document.body.dataset.page;
    if (page === 'home') setupHomePage();
    if (page === 'shop') setupShopPage();
    if (page === 'product') setupProductPage();
    if (page === 'wishlist') setupWishlistPage();
    if (page === 'checkout') setupCheckoutPage();
    if (page === 'contact') setupContactPage();

    updateBadges();
    setupScrollEffects();
    window.addEventListener('pageshow', e => {
      if (e.persisted) document.body.classList.remove('is-leaving');
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
