// ============================================================
// ViralGuide AI Storefront — Main Application
// ============================================================

import { StripeAPI } from './stripe.js';
import { showToast } from './notifications.js';

// State
let ebooks = [];
let stripeInstance = null;

// DOM Cache
const $app = document.getElementById('app');

// ============================================================
// Router
// ============================================================

function getRoute() {
  const path = window.location.pathname;
  const hash = window.location.hash.slice(1);
  const params = new URLSearchParams(window.location.search);

  // Check for success page (Stripe redirect)
  if (hash === 'success') {
    return { page: 'success', sessionId: params.get('session_id') };
  }

  // Product detail: /product/chatgpt-prompts-productivity
  const productMatch = path.match(/^\/product\/([^/]+)/);
  if (productMatch) {
    return { page: 'product', productId: productMatch[1] };
  }

  return { page: 'home' };
}

function navigate(path) {
  window.history.pushState(null, '', path);
  render();
}

// ============================================================
// Render
// ============================================================

async function render() {
  const route = getRoute();

  switch (route.page) {
    case 'success':
      renderSuccess(route.sessionId);
      break;
    case 'product':
      renderProductDetail(route.productId);
      break;
    default:
      renderHome();
      break;
  }
}

// ============================================================
// Home Page
// ============================================================

function renderHome() {
  const main = document.querySelector('main');
  if (!main) return;

  // Show all sections on home
  document.querySelector('.hero').style.display = 'block';
  document.querySelector('.products').style.display = 'block';
  document.querySelector('.about').style.display = 'block';

  renderProductGrid();
}

function renderProductGrid() {
  const grid = document.getElementById('productGrid');
  if (!grid) return;

  if (ebooks.length === 0) {
    grid.innerHTML = `
      <div class="skeleton" style="height: 400px;"></div>
      <div class="skeleton" style="height: 400px;"></div>
      <div class="skeleton" style="height: 400px;"></div>
    `;
    return;
  }

  grid.innerHTML = ebooks.map(ebook => `
    <div class="product-card">
      <div class="product-card-image">
        <div class="icon">📖</div>
        <span class="card-badge">Best Seller</span>
      </div>
      <div class="product-card-body">
        <h3 class="product-card-title">${escapeHtml(ebook.title)}</h3>
        <p class="product-card-subtitle">${escapeHtml(ebook.subtitle)}</p>
        <p class="product-card-desc">${escapeHtml(ebook.description)}</p>
        <div class="product-card-highlights">
          ${ebook.highlights.map(h => `<span class="highlight-tag">${escapeHtml(h)}</span>`).join('')}
        </div>
        <div class="product-card-footer">
          <span class="product-price"><span class="currency">$</span>${ebook.price.toFixed(2)}</span>
          <button class="btn btn-primary buy-now-btn" data-product-id="${ebook.id}">
            Buy Now
          </button>
        </div>
      </div>
    </div>
  `).join('');

  // Attach click handlers to "Buy Now" buttons
  grid.querySelectorAll('.buy-now-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
      // Navigate to product detail page
      const productId = btn.dataset.productId;
      navigate(`/product/${productId}`);
    });
  });
}

// ============================================================
// Product Detail Page
// ============================================================

function renderProductDetail(productId) {
  const ebook = ebooks.find(e => e.id === productId);
  const main = document.querySelector('main');

  // Hide hero and about sections
  document.querySelector('.hero').style.display = 'none';
  document.querySelector('.about').style.display = 'none';
  document.querySelector('.products').style.display = 'none';

  if (!ebook) {
    main.innerHTML = `
      <div class="container" style="padding: 80px 24px; text-align: center;">
        <h2>Product not found</h2>
        <p style="color: var(--text-muted); margin: 16px 0;">
          Sorry, we couldn't find that ebook.
        </p>
        <a href="/" class="btn btn-primary">Back to Store</a>
      </div>
    `;
    return;
  }

  main.innerHTML = `
    <section class="product-detail">
      <div class="container">
        <a href="/" class="back-link">← Back to all guides</a>
        <div class="product-detail-inner">
          <div class="product-detail-image">
            <div class="icon">📖</div>
          </div>
          <div class="product-detail-content">
            <h1>${escapeHtml(ebook.title)}</h1>
            <p class="subtitle">${escapeHtml(ebook.subtitle)}</p>
            <div class="price-large"><span class="currency">$</span>${ebook.price.toFixed(2)}</div>

            <div class="product-description">
              ${ebook.longDescription}
            </div>

            <div class="features-list">
              ${ebook.features.map(f => `
                <div class="feature-item">
                  <span class="feature-icon">✓</span>
                  <span>${escapeHtml(f)}</span>
                </div>
              `).join('')}
            </div>

            <button class="btn btn-primary btn-large btn-block purchase-btn" data-product-id="${ebook.id}">
              Buy Now — $${ebook.price.toFixed(2)}
            </button>
            <p style="color: var(--text-muted); font-size: 0.8rem; margin-top: 10px; text-align: center;">
              Secure checkout via Stripe
            </p>
          </div>
        </div>
      </div>
    </section>
  `;

  // Attach purchase handler
  document.querySelector('.purchase-btn').addEventListener('click', () => {
    handlePurchase(ebook);
  });
}

// ============================================================
// Success / Thank You Page
// ============================================================

function renderSuccess(sessionId) {
  const main = document.querySelector('main');
  
  // Hide all sections
  document.querySelector('.hero').style.display = 'none';
  document.querySelector('.products').style.display = 'none';
  document.querySelector('.about').style.display = 'none';

  main.innerHTML = `
    <div class="success-page">
      <div class="success-icon">🎉</div>
      <h1>Thank You for Your Purchase!</h1>
      <p>
        Your download link will be sent to your email shortly.
        You can also click the button below to download your ebook now.
      </p>
      <p style="font-size: 1rem; margin-bottom: 32px;">
        <strong>Need help?</strong> Email us at support@viralguide.ai
      </p>
      <a href="/" class="btn btn-primary btn-large">
        Browse More Guides
      </a>
    </div>
  `;
}

// ============================================================
// Purchase Handler
// ============================================================

async function handlePurchase(ebook) {
  const btn = document.querySelector('.purchase-btn');
  
  try {
    // Show loading state
    btn.disabled = true;
    btn.innerHTML = '<span class="btn-spinner"></span> Processing...';

    // Create Stripe Checkout session
    const session = await stripeInstance.createCheckoutSession({
      ebookId: ebook.id,
      title: ebook.title,
      price: ebook.price,
      successUrl: `${window.location.origin}/?session_id={CHECKOUT_SESSION_ID}#success`,
      cancelUrl: window.location.origin + '/product/' + ebook.id,
    });

    // Redirect to Stripe Checkout
    const { error } = await stripeInstance.stripe.redirectToCheckout({
      sessionId: session.id,
    });

    if (error) {
      throw error;
    }
  } catch (err) {
    console.error('Purchase error:', err);
    showToast('Checkout Error', err.message || 'Something went wrong. Please try again.', 'error');
    btn.disabled = false;
    btn.innerHTML = `Buy Now — $${ebook.price.toFixed(2)}`;
  }
}

// ============================================================
// Helpers
// ============================================================

function escapeHtml(str) {
  if (!str) return '';
  const div = document.createElement('div');
  div.appendChild(document.createTextNode(str));
  return div.innerHTML;
}

// ============================================================
// Load Config
// ============================================================

async function loadConfig() {
  try {
    const res = await fetch('/config/ebooks.json');
    if (!res.ok) throw new Error('Failed to load config');
    ebooks = await res.json();
    render();
  } catch (err) {
    console.error('Failed to load ebooks config:', err);
    showToast('Error', 'Failed to load store configuration', 'error');
  }
}

// ============================================================
// Init
// ============================================================

async function init() {
  // Initialize Stripe
  stripeInstance = new StripeAPI();

  // Load ebooks
  await loadConfig();

  // Handle browser back/forward
  window.addEventListener('popstate', render);
}

// Go!
document.addEventListener('DOMContentLoaded', init);