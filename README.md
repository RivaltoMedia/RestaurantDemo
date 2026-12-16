# Restaurant demo: Ember & Oak

A restaurant website with working online ordering, built as a portfolio concept by Rivalto Media. The restaurant is fictional.

Plain HTML, CSS and JavaScript. There's no build step and nothing to install. Upload the folder and it works.

## What works

- **Menu:** 35 dishes in 7 categories, each with its own photo, price, description and dietary labels. You can search by dish or ingredient, filter by vegetarian, vegan or gluten-free, and jump between categories.
- **Customizing:** every dish opens a dialog with its own options (cooking temperature, sides, add-ons, leave-offs, sizes, ice). Required choices are checked before the dish goes in the order, and the total updates as you choose.
- **Cart:** change quantities, edit or remove dishes, or clear the order. The cart survives page changes and refreshes.
- **Pickup or delivery:** switch at any time without losing the cart. Pickup offers ASAP or a scheduled time. Delivery asks for a sample address and shows the fee, the minimum and an estimated time.
- **Checkout:** subtotal, estimated tax, delivery fee, optional tip and total, then a sample confirmation.

**What's simulated:** payment, sending the order to a kitchen, and delivery drivers. Nothing typed at checkout is saved or sent anywhere.

## Where things live

| File | What it holds |
|---|---|
| `js/config.js` | Name, phone, address, hours, tax rate, tip choices, pickup and delivery settings |
| `js/menu-data.js` | Every dish, price, option, photo and dietary label. Also the home page favorites |
| `js/cart.js` | Cart rules and pricing (whole cents, so totals never round wrong) and saving the cart on the device |
| `js/fulfillment.js` | Open or closed status, pickup and delivery times, and `orderService`, the one place an order would be sent |
| `js/app.js` | Header, cart drawer, dish dialog, menu page and home page |
| `js/checkout.js` | Checkout page and confirmation |
| `styles.css` | All styling. The colors are at the top |
| `images/menu/` | One photo per dish, named after the dish id |
| `tools/check.py` | Pre-launch check (see below) |

To change a price, a description or an option, edit `js/menu-data.js` and refresh. Prices are written in cents: `1900` means $19.00.

## Before a real restaurant goes live

The front end is ready to connect to an ordering provider like Square or Toast. These parts need replacing or connecting:

- [ ] **Menu data:** use the restaurant's approved menu, prices and dietary information. Ideally `menu-data.js` is generated from the provider's catalog so the two never disagree.
- [ ] **Live availability:** sold-out items currently come from `available: false` in the data file. In production they should come from the provider.
- [ ] **Settings:** real hours, tax rate, delivery area, fee, minimum and prep times in `config.js`, or loaded from the provider.
- [ ] **Order submission:** replace `EO.orderService.submit()` in `fulfillment.js` with a call to a small server function (for example a Cloudflare Worker). The server must re-check every price and option from the provider's catalog, because anything sent from a browser can be edited.
- [ ] **Payment:** use the provider's hosted checkout or payment form so card numbers never touch this site. Never put secret API keys in these JavaScript files.
- [ ] **Kitchen routing:** the provider sends orders to the restaurant's POS or kitchen display.
- [ ] **Delivery:** connect a delivery service (the provider's own, or one like DoorDash Drive) for address checks, quotes and drivers.
- [ ] **Privacy:** add a privacy policy and terms. Keep customer details out of the browser's storage, as the demo does.
- [ ] Set `demo: false` in `config.js`, delete the `robots` meta tag and the `X-Robots-Tag` line in `_headers` so search engines can list the site, and replace the fictional footer note.
- [ ] Replace the address, (555) number and `.example` email in the HTML pages too, because previews and search engines read them before the JavaScript runs.
- [ ] Set `og:image` to the full address of `images/share.jpg` on the live domain.

## Check before uploading

`python tools/check.py` confirms the menu data is consistent, every photo exists, links work, the pages follow the security policy in `_headers`, and the folder is under GitHub's 100-file upload limit.

## Put it online (Cloudflare)

1. Create a GitHub repository and upload everything inside this folder (open the folder, Ctrl + A, drag into GitHub). Don't drag the `ember-oak` folder itself, or the files end up one level too deep.
2. In Cloudflare, go to **Workers & Pages > Create application > Import a repository**. Pick the repository, name the project `ember-oak-demo` (it must match `name` in `wrangler.jsonc`), leave the build command empty and keep the deploy command as `npx wrangler deploy`.
3. When it's deployed, open the Worker and add a custom domain under **Settings > Domains & Routes**, for example a `rivaltomedia.com` subdomain.

`.assetsignore` keeps this README, the credits, the Cloudflare settings and `tools/` from being published. `_headers` adds the security headers and tells search engines not to list the demo.
