# 🛡️ Secret Message Lock (Static Web App)

A zero-server, responsive web application built with **HTML5, CSS3, JavaScript, and the browser Web Crypto API (`AES-256-GCM` + `PBKDF2`)**. Ready to upload directly to **GitHub** and deploy with **GitHub Pages** (or Netlify / Vercel / Cloudflare Pages) so you can access and share encrypted links from anywhere.

---

## 📁 Project Structure

```text
├── index.html          # Account Sign In / Create Account & Sender Dashboard
├── receive.html        # Shareable receiver page with 3D animated lock box
├── css/
│   └── style.css       # Responsive cyber-glass UI, mobile layout & 3D box
├── js/
│   ├── crypto.js       # Browser AES-256-GCM encryption/decryption & PBKDF2
│   ├── storage.js      # Browser localStorage accounts & saved link history
│   ├── common.js       # Shared clipboard, formatting & Web Audio helpers
│   ├── app.js          # Auth & sender dashboard controller (index.html)
│   └── receiver.js     # Receiver lock box & decryption controller (receive.html)
├── sounds/
│   ├── unlock.wav      # Gentle unlock chime
│   └── error.wav       # Access denied warning buzzer
├── .github/
│   └── workflows/
│       └── pages.yml   # Automatically deploys the static site to GitHub Pages
├── .nojekyll           # Ensures GitHub Pages serves all static files as-is
└── README.md           # Deployment & usage guide
```

---

## ▶️ Run Locally

From this project folder, start the included local server:

```bash
python app.py
```

Open `http://localhost:8000/` in a modern browser. To choose a different port:

```bash
python app.py --port 8080
```

Web Crypto requires HTTPS or localhost. The included server on `localhost` satisfies that requirement.

---

## 🚀 Deploy to GitHub Pages (Access From Anywhere)

1. Create a repository on [GitHub](https://github.com/new).
2. Push this project to its `main` or `master` branch. The included GitHub Actions workflow stages only the static website files and deploys them automatically.
3. In the repository, open **Settings → Pages** and set **Build and deployment → Source** to **GitHub Actions**.
4. Open the **Actions** tab and wait for **Deploy static site to GitHub Pages** to finish successfully.
5. Open your live URL:
   ```text
   https://<your-github-username>.github.io/<your-repo-name>/
   ```
   The workflow also runs again whenever you push to `main` or `master`. The published site works over HTTPS on desktop and mobile browsers.

The GitHub Pages deployment is static; `app.py` remains available for local development and is not included in the published site.

---

## 🔐 How It Works

1. **Create Account / Sign In:** Accounts are created directly in your browser using salted `PBKDF2-SHA256` password hashes stored in `localStorage`.
2. **Encrypt & Create Link:** Your message is encrypted in your browser with **AES-256-GCM** using a key derived from your secret key (`SEC-XXXX-XXXX-XXXX`), and the ciphertext + tamper-proof expiration metadata are placed in the URL hash (`receive.html#...`).
3. **Share Separately:** Send the **Receiver Link** and the **Secret Key** separately. Without the key, no one can decrypt the link.
4. **Unlock Anywhere:** The receiver opens the link on any phone or computer, enters the key into the 3D lock box, and decrypts the message locally in their browser.

> **Static Hosting Note:** Because this version runs purely in the browser with no backend server or database, accounts and saved link history stay in your browser's `localStorage`, and one-time burn/attempt tracking is per-browser rather than synced across separate devices.

                          

**Now our secret message is live on internet . Everyone can access the website through the link below .**

**Website Link : https://deployer-sooty-six.vercel.app/ **
