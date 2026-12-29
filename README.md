# ☀️ Lightify

> Smartly toggles any website's dark theme into a highly readable light theme.

Lightify is a lightweight Chrome Extension that intelligently detects when a website is using a dark theme and automatically inverts it to a clean, readable light mode. Great for reading during the day, using brightly lit screens, or if you simply prefer light themes over built-in dark modes!

![Lightify Promo](webstore_promo_marquee.png)

## 🌟 Features

- **Smart Detection:** Automatically evaluates the computed background and text colors of a page to determine if it's currently using a dark theme.
- **Seamless Inversion:** Uses non-destructive CSS filtering to invert the page, while intelligently excluding images, videos, and SVGs so media retains its natural colors.
- **Site-Specific Toggles:** Turn it on globally, or enable/disable it on a per-domain basis depending on your preference.
- **Privacy First:** Zero tracking and no data collection. All processing happens entirely local to your device.

## 📦 Installation

**From the Chrome Web Store:**
Install Lightify directly from the [Chrome Web Store](https://chromewebstore.google.com/detail/lightify/pbfhdcpalnibplcpgfeoiaelpmdcojaj)!

**From Source (Developer Mode):**
To run Lightify locally on your own machine:

1. Clone or download this repository to your local computer.
2. Open Google Chrome.
3. Type `chrome://extensions/` in the URL bar and hit enter.
4. Toggle **Developer mode** in the top right corner.
5. Click **Load unpacked** in the top left corner.
6. Select the `lightify` folder from your computer.
7. The extension is now installed! You can pin it to your toolbar for easy access.

## 🛠 Usage

1. Click the Lightify icon in your Chrome toolbar to open the popup interface.
2. **Current Site:** Toggle the switch to explicitly enable or disable Lightify for the specific domain you are currently browsing.
3. **Global Status:** Toggle the switch to enable or disable Lightify automatically across *all* websites. Per-site settings take precedence over the global default.

## 👨‍💻 Development

Lightify is built using vanilla Web Technologies (HTML, CSS, JavaScript) utilizing the Manifest V3 framework. 

### Structure:
- `manifest.json`: The core configuration defining permissions and scripts.
- `background.js`: Service worker managing state initialization.
- `content_script.js`: Core logic for detecting site colors and applying the Lightify CSS class.
- `styles.css`: The actual CSS injected to invert dark themes.
- `popup.html` / `popup.js` / `popup.css`: The toolbar popup interface user experience.

### Testing and packaging

With Node.js 22 and the `zip` command installed:

```bash
node --test test/*.test.mjs
node scripts/package.mjs
```

The ZIP is written to `dist/lightify.zip`. The package script includes only extension runtime files. CI runs the tests and builds a downloadable ZIP on pushes and pull requests.

### Chrome Web Store releases

The **Release to Chrome Web Store** workflow runs on manual dispatch from `main`. It validates and packages the checked-out commit, then uploads and submits the ZIP for review after the `chrome-web-store` environment permits the publish job. Chrome may take time to review the update.

One-time setup

1. Enable the Chrome Web Store API and IAM Service Account Credentials API in a Google Cloud project and create a service account. Add its email under **Account** in the [Chrome Web Store Developer Dashboard](https://chrome.google.com/webstore/devconsole). Grant the service account the `roles/iam.serviceAccountTokenCreator` role on itself so the authentication action can generate a scoped access token. See [Google's service account guide](https://developer.chrome.com/docs/webstore/service-accounts/) and the [authentication action documentation](https://github.com/google-github-actions/auth#inputs-generating-oauth-20-access-tokens).
2. In GitHub, create the `chrome-web-store` environment under **Settings → Environments**. Configure required reviewers and restrict deployment to `main` where your GitHub plan supports these protections.
3. Add the environment secret `CHROME_SERVICE_ACCOUNT_JSON` containing the service account JSON key. Treat this key as a password, restrict access, and rotate it periodically. Never commit it. If your organization prohibits service account keys, configure keyless authentication before using this workflow.
4. Add environment variables `CHROME_PUBLISHER_ID` and `CHROME_EXTENSION_ID`. The publisher ID appears under **Publisher → Settings** in the dashboard. The Lightify extension ID is `pbfhdcpalnibplcpgfeoiaelpmdcojaj`.

For each release

1. Increase `version` in `manifest.json` above the version currently published in the store. Check the dashboard for pending submissions.
2. Merge the changes into `main` and confirm CI passes.
3. In **Actions**, select **Release to Chrome Web Store**, choose `main`, and run the workflow. Approve the environment deployment if required.
4. Check the workflow and the Developer Dashboard for review and publication status.

The workflow does not publish on ordinary pushes. A successful submission still requires Chrome Web Store review. If store visibility was changed manually, Google may require one manual dashboard publication with the new visibility before API publishing works again.

## 📝 License

MIT License. See `LICENSE` for more details.
