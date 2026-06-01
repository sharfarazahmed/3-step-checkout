# Brimsedge — 3-Step Checkout Prototype

A frontend-only checkout simulation for the **Foundations of Async JavaScript** course.

## Run

Because `index.html` loads `data.json` via `fetch`, modern browsers require a local HTTP server (the `file://` protocol blocks fetch).

Pick any one:

```bash
# Python 3
python3 -m http.server 8000

# Node
npx serve .

# PHP
php -S localhost:8000
```

Then open <http://localhost:8000>.

> Tip: if you double-click `index.html` directly and see a data-loading error, that's the browser's `file://` CORS restriction — use one of the commands above.

## Features

- 3-step progress indicator with smooth step transitions
- **Step 1 — Order Summary**: course details from `data.json`, coupon field with live validation (try `SAVE10`, `HALF`, `FRIEND20`, `WELCOME25`)
- **Step 2 — Customer Info**: name, email, phone, country (20 options), required Terms checkbox
- **Step 3 — Payment**: auto-formatted card number (incl. paste), MM/YY expiry with past-date rejection, 3-digit masked CVV, real **Luhn** validation
- **Confirmation**: CSS-only animated checkmark, order ID, "Download Receipt" → PDF via `html2pdf.js`
- **Persistent order summary**: sidebar on desktop, collapsible top panel on mobile

## Files

```
index.html      Markup
styles.css      Design system + responsive layout
app.js          Logic, validation, state
data.json       Course / coupons / countries seed data
```

## Test card numbers (Luhn-valid)

- `4242 4242 4242 4242`
- `5555 5555 5555 4444`

Use any future MM/YY and any 3-digit CVV.

## Notes

- No real payments are processed.
- SVG logo is embedded directly in `index.html`.
- No build tools required.
