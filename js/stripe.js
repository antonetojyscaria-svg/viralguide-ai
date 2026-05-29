// ============================================================
// ViralGuide AI Storefront — Stripe Integration
// ============================================================

export class StripeAPI {
  constructor() {
    this.stripe = null;
    this.publishableKey = null;
    this.backendUrl = null;
    this.initialized = false;
  }

  /**
   * Initialize Stripe with the publishable key
   * In production, the key should come from a .env or config
   */
  async init() {
    if (this.initialized) return;

    // Try to get publishable key from various sources
    this.publishableKey = this._getPublishableKey();
    
    if (!this.publishableKey) {
      console.warn(
        'Stripe publishable key not found.\n' +
        'Set VITE_STRIPE_PUBLISHABLE_KEY in your .env file\n' +
        'or add a meta tag: <meta name="stripe-pk" content="pk_...">\n' +
        'Falling back to placeholder mode (checkout will not work).'
      );
      this.initialized = true;
      return;
    }

    try {
      this.stripe = Stripe(this.publishableKey);
      this.initialized = true;
      console.log('Stripe initialized successfully');
    } catch (err) {
      console.error('Failed to initialize Stripe:', err);
      throw new Error('Payment system failed to initialize');
    }
  }

  /**
   * Get the publishable key from the best available source
   */
  _getPublishableKey() {
    // 1. Check for meta tag (easiest for static sites)
    const meta = document.querySelector('meta[name="stripe-pk"]');
    if (meta) return meta.getAttribute('content');

    // 2. Check for environment variable on window
    if (window.VITE_STRIPE_PUBLISHABLE_KEY) {
      return window.VITE_STRIPE_PUBLISHABLE_KEY;
    }

    // 3. Check for Vite-style env injection
    if (typeof import.meta !== 'undefined' && import.meta.env) {
      return import.meta.env.VITE_STRIPE_PUBLISHABLE_KEY;
    }

    return null;
  }

  /**
   * Create a Stripe Checkout session
   * Uses the embedded buy-button approach for one-time payments
   */
  async createCheckoutSession({ ebookId, title, price, successUrl, cancelUrl }) {
    // Ensure stripe is initialized
    if (!this.initialized) {
      await this.init();
    }

    if (!this.stripe) {
      throw new Error('Stripe is not configured. Please set your Stripe publishable key.');
    }

    // For static sites without a backend, we use Stripe Payment Links
    // or we redirect to pre-configured Stripe product pages
    // 
    // Option 1: Use configured Stripe Payment Links (set in stripe-config.json)
    const config = await this._loadStripeConfig();
    const productConfig = config.products && config.products[ebookId];

    if (productConfig && productConfig.paymentLink) {
      // Redirect to the pre-configured Stripe Payment Link
      window.location.href = productConfig.paymentLink;
      // Return a placeholder — the redirect will happen immediately
      return { id: 'redirecting' };
    }

    if (productConfig && productConfig.priceId) {
      // Use Stripe Checkout with a pre-created price
      const { error } = await this.stripe.redirectToCheckout({
        lineItems: [{ price: productConfig.priceId, quantity: 1 }],
        mode: 'payment',
        successUrl: successUrl,
        cancelUrl: cancelUrl,
        customerEmail: '',
      });

      if (error) throw error;
      return { id: 'redirecting' };
    }

    // Option 3: No Stripe products configured yet
    // Show instructions to the developer
    console.warn(
      `No Stripe product configured for "${title}" (${ebookId}).\n` +
      `To set up:\n` +
      `1. Go to Stripe Dashboard > Products > Add Product\n` +
      `2. Create a product named "${title}" with price $${price}\n` +
      `3. Copy the Price ID (starts with price_xxx)\n` +
      `4. Add it to config/stripe-config.json\n\n` +
      `OR: Create a Payment Link and add it to config/stripe-config.json`
    );
    
    throw new Error(
      `Payment not configured for this product yet. ` +
      `The store owner needs to set up Stripe products. ` +
      `See console for instructions.`
    );
  }

  /**
   * Load stripe configuration (price IDs and payment links)
   */
  async _loadStripeConfig() {
    try {
      const res = await fetch('/config/stripe-config.json');
      if (res.ok) {
        return await res.json();
      }
    } catch (e) {
      // File doesn't exist yet — that's fine
    }
    return { products: {} };
  }
}