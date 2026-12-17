/**
 * SEVINCH — Interactive behavior
 * - Mobile navigation
 * - Product filtering
 * - Cart (in-memory)
 * - Order form handling
 * - Small UI helpers
 */
(() => {
  'use strict';

  // ---------- Helpers ----------
  const $ = (sel, ctx = document) => ctx.querySelector(sel);
  const $$ = (sel, ctx = document) => Array.from(ctx.querySelectorAll(sel));
  const formatPrice = (n) => Number(n).toLocaleString('uz-UZ') + " so'm";

  // ---------- Mobile nav ----------
  const navToggle = $('#nav-toggle');
  const mainNav = $('#main-nav');
  const header = $('#site-header');

  function openNav() {
    navToggle.classList.add('is-open');
    mainNav.classList.add('is-open');
    navToggle.setAttribute('aria-expanded', 'true');
    navToggle.setAttribute('aria-label', 'Menyuni yopish');
    document.body.classList.add('nav-open');
  }
  function closeNav() {
    navToggle.classList.remove('is-open');
    mainNav.classList.remove('is-open');
    navToggle.setAttribute('aria-expanded', 'false');
    navToggle.setAttribute('aria-label', 'Menyuni ochish');
    document.body.classList.remove('nav-open');
  }

  if (navToggle && mainNav) {
    navToggle.addEventListener('click', () => {
      const isOpen = mainNav.classList.contains('is-open');
      isOpen ? closeNav() : openNav();
    });

    // Close when clicking a nav link
    $$('.nav-link', mainNav).forEach(link => {
      link.addEventListener('click', () => closeNav());
    });

    // Close on Escape
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && mainNav.classList.contains('is-open')) {
        closeNav();
        navToggle.focus();
      }
    });

    // Reset on resize to desktop
    let resizeTimer;
    window.addEventListener('resize', () => {
      window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(() => {
        if (window.innerWidth > 920) {
          closeNav();
          mainNav.classList.remove('is-open');
        }
      }, 100);
    });
  }

  // Header shadow on scroll
  function handleHeaderScroll() {
    if (!header) return;
    if (window.scrollY > 10) {
      header.classList.add('is-scrolled');
    } else {
      header.classList.remove('is-scrolled');
    }
  }
  window.addEventListener('scroll', handleHeaderScroll, { passive: true });
  handleHeaderScroll();

  // ---------- Product filtering ----------
  const filterButtons = $$('.filter-btn[data-filter]');
  const productCards = $$('.product-card[data-category]');

  function applyFilter(filter) {
    productCards.forEach(card => {
      const category = card.getAttribute('data-category');
      const match = filter === 'all' || category === filter;
      card.classList.toggle('is-hidden', !match);
    });

    filterButtons.forEach(btn => {
      const isActive = btn.getAttribute('data-filter') === filter;
      btn.classList.toggle('active', isActive);
      btn.setAttribute('aria-selected', String(isActive));
      btn.setAttribute('tabindex', isActive ? '0' : '-1');
    });
  }

  filterButtons.forEach(btn => {
    btn.addEventListener('click', () => {
      applyFilter(btn.getAttribute('data-filter'));
    });
  });

  // Footer category links
  $$('[data-footer-filter]').forEach(link => {
    link.addEventListener('click', (e) => {
      const filter = link.getAttribute('data-footer-filter');
      if (filter) {
        // Let the anchor scroll happen, but apply filter
        applyFilter(filter);
        // Sync the visible filter buttons
      }
    });
  });

  // ---------- Cart ----------
  const cartBtn = $('#cart-btn');
  const cartOverlay = $('#cart-overlay');
  const cartClose = $('#cart-close');
  const cartItemsEl = $('#cart-items');
  const cartEmpty = $('#cart-empty');
  const cartFooter = $('#cart-footer');
  const cartCountEl = $('#cart-count');
  const cartTotalEl = $('#cart-total');
  const cartCheckout = $('#cart-checkout');
  const cartEmptyShop = $('#cart-empty-shop');

  /** @type {Array<{name: string, price: number, qty: number}>} */
  let cart = [];

  function cartQtyTotal() {
    return cart.reduce((sum, item) => sum + item.qty, 0);
  }
  function cartSum() {
    return cart.reduce((sum, item) => sum + item.price * item.qty, 0);
  }

  function updateCartBadge() {
    const total = cartQtyTotal();
    cartCountEl.textContent = String(total);
    cartCountEl.classList.toggle('has-items', total > 0);
  }

  function renderCart() {
    // Clear existing item rows (keep empty state)
    $$('.cart-item', cartItemsEl).forEach(el => el.remove());

    if (cart.length === 0) {
      cartEmpty.style.display = 'flex';
      cartFooter.style.display = 'none';
    } else {
      cartEmpty.style.display = 'none';
      cartFooter.style.display = 'block';

      cart.forEach((item, index) => {
        const row = document.createElement('div');
        row.className = 'cart-item';
        row.innerHTML = `
          <div class="cart-item-info">
            <p class="cart-item-name"></p>
            <p class="cart-item-price"></p>
          </div>
          <div class="cart-item-controls">
            <button class="qty-btn" data-action="dec" data-index="${index}" aria-label="Miqdorni kamaytirish">−</button>
            <span class="cart-item-qty">${item.qty}</span>
            <button class="qty-btn" data-action="inc" data-index="${index}" aria-label="Miqdorni oshirish">+</button>
          </div>
          <button class="cart-item-remove" data-action="remove" data-index="${index}" aria-label="O'chirish">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>
          </button>
        `;
        $('.cart-item-name', row).textContent = item.name;
        $('.cart-item-price', row).textContent = formatPrice(item.price);
        cartItemsEl.appendChild(row);
      });
    }

    cartTotalEl.textContent = formatPrice(cartSum());
    updateCartBadge();
  }

  function addToCart(name, price) {
    const existing = cart.find(i => i.name === name);
    if (existing) {
      existing.qty += 1;
    } else {
      cart.push({ name, price: Number(price), qty: 1 });
    }
    renderCart();
    showToast('"' + name + '" savatchaga qo\'shildi');
  }

  function openCart() {
    cartOverlay.classList.add('is-open');
    cartOverlay.setAttribute('aria-hidden', 'false');
    document.body.classList.add('cart-open');
    // Focus close button for accessibility
    requestAnimationFrame(() => cartClose.focus({ preventScroll: true }));
  }
  function closeCart() {
    cartOverlay.classList.remove('is-open');
    cartOverlay.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('cart-open');
  }

  if (cartBtn) cartBtn.addEventListener('click', openCart);
  if (cartClose) cartClose.addEventListener('click', closeCart);
  if (cartOverlay) {
    cartOverlay.addEventListener('click', (e) => {
      if (e.target === cartOverlay) closeCart();
    });
  }
  if (cartEmptyShop) {
    cartEmptyShop.addEventListener('click', () => closeCart());
  }

  // Cart item actions (event delegation)
  cartItemsEl.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-action]');
    if (!btn) return;
    const index = Number(btn.getAttribute('data-index'));
    const action = btn.getAttribute('data-action');
    const item = cart[index];
    if (!item) return;

    if (action === 'inc') {
      item.qty += 1;
    } else if (action === 'dec') {
      item.qty -= 1;
      if (item.qty <= 0) cart.splice(index, 1);
    } else if (action === 'remove') {
      cart.splice(index, 1);
    }
    renderCart();
  });

  // Quick add buttons
  $$('.quick-add[data-name]').forEach(btn => {
    btn.addEventListener('click', () => {
      const name = btn.getAttribute('data-name');
      const price = btn.getAttribute('data-price');
      addToCart(name, price);
    });
  });

  // Checkout -> scroll to form and prefill message
  if (cartCheckout) {
    cartCheckout.addEventListener('click', () => {
      if (cart.length === 0) return;
      const summary = cart.map(i => `${i.name} x ${i.qty} (${formatPrice(i.price * i.qty)})`).join(', ');
      const total = formatPrice(cartSum());
      const messageField = $('#message');
      const productField = $('#product');
      if (messageField) {
        const prefix = "Buyurtma: " + summary + ". Jami: " + total + ".";
        messageField.value = prefix;
      }
      // If only one product, try to select it
      if (cart.length === 1 && productField) {
        const name = cart[0].name;
        const options = Array.from(productField.options);
        const match = options.find(o => o.value.toLowerCase().indexOf(name.toLowerCase()) !== -1);
        if (match) productField.value = match.value;
      }
      closeCart();
      const contactSection = $('#aloqa');
      if (contactSection) {
        contactSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
        // focus name after scroll
        setTimeout(() => {
          const nameInput = $('#name');
          if (nameInput) nameInput.focus({ preventScroll: true });
        }, 400);
      }
      showToast("Buyurtma ma'lumotlari formaga qo'shildi");
    });
  }

  // Close cart on Escape
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && cartOverlay.classList.contains('is-open')) {
      closeCart();
      cartBtn.focus();
    }
  });

  // ---------- Order form ----------
  const orderForm = $('#order-form');
  const formError = $('#form-error');
  const formSuccess = $('#form-success');
  const successSummary = $('#success-summary');
  const newOrderBtn = $('#new-order-btn');

  function showFormError(msg) {
    formError.textContent = msg;
    formError.classList.add('is-visible');
  }
  function clearFormError() {
    formError.textContent = '';
    formError.classList.remove('is-visible');
  }

  function normalizePhone(value) {
    return value.replace(/[^\d+]/g, '');
  }
  function isValidPhone(value) {
    const digits = value.replace(/\D/g, '');
    return digits.length >= 9 && digits.length <= 13;
  }

  if (orderForm) {
    orderForm.addEventListener('submit', (e) => {
      e.preventDefault();
      clearFormError();

      const name = $('#name').value.trim();
      const phone = $('#phone').value.trim();
      const product = $('#product').value;
      const message = $('#message').value.trim();

      if (name.length < 2) {
        showFormError("Iltimos, ismingizni kiriting.");
        $('#name').focus();
        return;
      }
      if (!isValidPhone(phone)) {
        showFormError("Iltimos, telefon raqamingizni to'g'ri kiriting (masalan: +998 90 123 45 67).");
        $('#phone').focus();
        return;
      }

      // Build summary
      const parts = [];
      parts.push('<p><span class="summary-label">Ism:</span> ' + escapeHtml(name) + '</p>');
      parts.push('<p><span class="summary-label">Telefon:</span> ' + escapeHtml(phone) + '</p>');
      if (product) parts.push('<p><span class="summary-label">Mahsulot:</span> ' + escapeHtml(product) + '</p>');
      if (message) parts.push('<p><span class="summary-label">Xabar:</span> ' + escapeHtml(message) + '</p>');

      successSummary.innerHTML = parts.join('');

      // Show success, hide form
      orderForm.style.display = 'none';
      formSuccess.classList.add('is-visible');

      // Reset cart after successful order
      cart = [];
      renderCart();

      // Scroll success into view a bit
      formSuccess.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    });
  }

  if (newOrderBtn) {
    newOrderBtn.addEventListener('click', () => {
      orderForm.reset();
      clearFormError();
      successSummary.innerHTML = '';
      formSuccess.classList.remove('is-visible');
      orderForm.style.display = 'block';
      $('#name').focus({ preventScroll: true });
    });
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }

  // ---------- Toast ----------
  const toast = $('#toast');
  let toastTimer = null;

  function showToast(message) {
    if (!toast) return;
    toast.textContent = message;
    toast.classList.add('is-visible');
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => {
      toast.classList.remove('is-visible');
    }, 2600);
  }

  // ---------- Back to top ----------
  const backToTop = $('#back-to-top');
  if (backToTop) {
    backToTop.addEventListener('click', () => {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  }

  // ---------- Smooth anchor fallback for older browsers / offset ----------
  // Native smooth scroll is enabled via CSS. This adds a small offset for the sticky header.
  $$('.nav-link[href^="#"], a.brand[href^="#"], .hero-scroll[href^="#"]').forEach(link => {
    link.addEventListener('click', (e) => {
      const targetId = link.getAttribute('href');
      if (!targetId || targetId === '#') return;
      const target = document.querySelector(targetId);
      if (!target) return;
      e.preventDefault();
      const headerH = header ? header.offsetHeight : 0;
      const top = target.getBoundingClientRect().top + window.scrollY - headerH - 10;
      window.scrollTo({ top: Math.max(top, 0), behavior: 'smooth' });
      // update hash without jump
      history.pushState(null, '', targetId);
    });
  });

  // ---------- Initial render ----------
  renderCart();
})();
