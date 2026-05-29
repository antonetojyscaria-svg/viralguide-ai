# ViralGuide AI — Storefront

A lightweight, single-page web storefront for selling ebook PDFs with Stripe Checkout integration. Built with Vite + vanilla JS for zero framework overhead.

## Quick Start

```bash
# Install dependencies
npm install

# Start dev server (with hot reload)
npm run dev

# Build for production (outputs to dist/)
npm run build

# Preview production build
npm run preview
```

## Adding a New Ebook

Edit `config/ebooks.json` and add a new entry following the existing format:

```json
{
  "id": "your-ebook-slug",
  "title": "Ebook Title",
  "subtitle": "Short tagline",
  "description": "Brief summary (1-2 sentences)",
  "longDescription": "<p>HTML description with <ul><li>features</li></ul></p>",
  "price": 9.99,
  "highlights": ["Feature 1", "Feature 2", "Feature 3"],
  "features": ["PDF format", "Lifetime access"]
}
```

That's it — the storefront reads this file dynamically and renders everything.

## Setting Up Stripe Payments

### 1. Create a Stripe Account
Go to [stripe.com](https://stripe.com) and sign up.

### 2. Get Your API Keys
- Visit **Stripe Dashboard > Developers > API Keys**
- Copy your **Publishable Key** (starts with `pk_`)
- Copy your **Secret Key** (starts with `sk_`)

### 3. Set the Publishable Key
Add a `<meta>` tag to `index.html`:

```html
<meta name="stripe-pk" content="pk_live_YOUR_PUBLISHABLE_KEY">
```

### 4. Create Products in Stripe
For each ebook, create a Stripe product:

1. **Stripe Dashboard > Products > Add Product**
2. Name: match the ebook title
3. Price: match the ebook price
4. Copy the **Price ID** (starts with `price_`)

### 5. Configure Price IDs
Edit `config/stripe-config.json`:

```json
{
  "products": {
    "chatgpt-prompts-productivity": {
      "priceId": "price_YOUR_PRICE_ID"
    },
    "side-hustle-starter": {
      "priceId": "price_YOUR_PRICE_ID"
    }
  }
}
```

### Alternative: Use Stripe Payment Links
1. **Stripe Dashboard > Payment Links > Create**
2. Select the product, set price
3. Copy the Payment Link URL
4. Add it to `config/stripe-config.json` as `"paymentLink"`

## Deploying

### Option 1: Netlify (Recommended — Free)
```bash
# Build the site
npm run build

# Drag and drop the dist/ folder to https://app.netlify.com/drop
# Or connect your Git repo
```

### Option 2: Vercel
```bash
npm run build
# Install Vercel CLI: npm i -g vercel
vercel --prod
```

### Option 3: Cloudflare Pages
Connect your repo in the Cloudflare dashboard — it auto-detects Vite builds.

### Option 4: GitHub Pages
```bash
npm run build
# Push the dist/ folder to your repo's gh-pages branch
```

## How It Works

1. **Product Listings** — Reads from `config/ebooks.json` and renders a grid of product cards
2. **Product Detail** — Clicking "Buy Now" navigates to a detail page with full description
3. **Stripe Checkout** — The "Purchase" button finds the matching Price ID and redirects to Stripe's hosted checkout
4. **Thank You Page** — After successful payment, Stripe redirects back to a success page

## File Structure

```
storefront/
├── index.html              # Main entry point
├── vite.config.js          # Dev server & build config
├── package.json            # Dependencies
├── .env.example            # Environment variable template
├── .gitignore
├── config/
│   ├── ebooks.json         # Product data — edit this to add books
│   └── stripe-config.json  # Stripe Price IDs & Payment Links
├── css/
│   └── style.css           # All styles
├── js/
│   ├── main.js             # App logic, routing, rendering
│   ├── stripe.js           # Stripe Checkout integration
│   └── notifications.js    # Toast notifications
├── images/                 # Cover images go here
└── dist/                   # Production build output
```

## Owner Contact

The Stripe dashboard contact email is: **antonetojyscaria@gmail.com**

## Tech Stack

- **Vite** — Lightning-fast dev server and build tool
- **Vanilla JS** — No framework overhead, minimal bundle size
- **Stripe.js** — Secure payment processing
- **CSS Custom Properties** — Easy theming, dark mode included