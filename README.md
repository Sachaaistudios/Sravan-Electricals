# Sravan Electricals

Online store with an admin panel. The site is plain HTML, CSS and JavaScript in `public/`; the server is two Netlify Functions in `netlify/`.

## Run on your computer

```powershell
$env:ADMIN_PASSWORD = "choose-a-password-of-10-or-more"; node tools/serve.js
```

Store: http://localhost:5173 · Admin: http://localhost:5173/admin/

Local data is kept in `.data/` and is not uploaded.

## Go live on Netlify

1. Push this repository to GitHub and import it in Netlify. Settings are read from `netlify.toml`.
2. In Netlify, add the environment variable `ADMIN_PASSWORD` with a long password used nowhere else, then redeploy.
3. Open `/admin/`, sign in, and fill in **Settings** (WhatsApp, phone, address, delivery charges).
4. Replace the sample products with your real ones, with photos.

**Changing the password:** on the admin sign-in page choose **Change password**. It needs the current password, and signs everyone out.

**Forgotten password:** set `ADMIN_PASSWORD` in Netlify to a new value (one not used before) and redeploy. That cancels the password set on the admin page.

## What the admin does

Products (add, edit, delete, stock, photos), orders and their status, quote requests, and store settings.

## Not included

Online payment, customer accounts, stock counting, notifications when an order arrives (check the admin), and separate logins for several staff.

## Photo credits

The banner photos in `images/photos/` are from Unsplash under the [Unsplash License](https://unsplash.com/license).

| File | Photographer | Source |
| --- | --- | --- |
| hero.jpg | Federica Giusti | https://unsplash.com/photos/glass-light-bulb-my6gx6s_Fr8 |
| living.jpg | Brad Chapman | https://unsplash.com/photos/a-living-room-with-a-large-ceiling-fan-a3fqjq5Y4vU |
| kitchen.jpg | Linus Belanger | https://unsplash.com/photos/a-kitchen-mixer-sitting-on-top-of-a-counter-PMmT4x3NeIM |
| site.jpg | Toolmash Expo | https://unsplash.com/photos/electrician-testing-electrical-panel-with-multimeter-PkHf7BUWbtk |

