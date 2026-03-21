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

### Packaging for Release
If modifying the codebase and preparing a new zip release for the Web Store:
```bash
zip -r lightify-release.zip manifest.json background.js content_script.js popup.html popup.js popup.css styles.css icons/
```

## 📝 License

MIT License. See `LICENSE` for more details.
