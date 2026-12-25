# RentPower — Taiwan Rent Electricity Auditor

**Live site:** [https://peterkuo.github.io/rent-power/](https://peterkuo.github.io/rent-power/) · **Public directory:** [More free tools](https://peterkuo.github.io/webApps/) · **Current release:** `v001 · Beta`

RentPower helps tenants in Taiwan audit landlord electricity rates (e.g., NT$5.5–7.0/kWh) against **Taipower's 6-tier progressive residential tariff** in seconds. It supports meter reading subtraction or direct kWh sliders, summer vs. non-summer seasons, bi-monthly vs. monthly billing cycles, shared main-meter simulations (2–8 suites), and one-tap export of **1080×1350 PNG verification cards** and ready-to-paste **LINE / Threads messages**.

## Key Features

- **Taipower 6-Tier Engine**: Defaults to the current Taipower residential non-TOU progressive schedule (effective 2025/10/01: Summer 1.78 / 2.55 / 3.80 / 5.14 / 6.44 / 8.86; Non-Summer 1.78 / 2.26 / 3.13 / 4.24 / 5.27 / 7.03) with a toggle to compare the 2024/04 legacy schedule.
- **Instant Verdict & Boba Equivalent**: Highlights overcharges in red with percentage and boba/bento equivalents, or switches to Taipower green when a landlord's charge is fair (within NT$30).
- **Shared Main-Meter Simulator**: Test whether a whole-floor shared meter (2–8 suites with similar usage) justifies higher flat rates.
- **Dual-Style Card Studio (Canvas PNG)**: Switch between a clean **Polite Landlord Check** card and a high-contrast **Dcard / Threads Social** card, rendered offline at `1080×1350` (4:5) with Safari-safe rounded rectangle drawing and editable message copy.
- **2024/07/15 Taiwan Rental Rule Modal**: Quick legal summary covering per-kWh caps, non-metered caps, transparency duties, common-area restrictions, Consumer Protection Act Art. 56-1 penalties (NT$30k–300k, escalating to NT$50k–500k), and the 1950 hotline.

## Languages (Beta)

Product UI is fully localized in **Traditional Chinese (Taiwan)** (`zh-TW`) and **English** (`en`). System help, install instructions, and offline update notices are translated into all **18 languages** from the shared kit; the remaining 16 locales temporarily fall back to English for calculator-specific strings during the Beta period. Automatic mode follows the browser's primary language (or English if unsupported).

## Privacy & Page Views

- All meter readings, rates, shared-suite simulations, and saved settings stay strictly in your browser (`localStorage`: `rent-power.state` and `rent-power.language`).
- On the official site only, [GoatCounter](https://www.goatcounter.com/help/privacy) counts online page visits under the fixed path `/rent-power/` with a fixed title and random cache buster. URL parameters, fragments, readings, and actions are excluded. Local previews, offline launches, and downloaded HTML files skip counting.

## Updates and Offline Use

Browser tabs check for a new release when opened or reloaded. An installed app keeps an isolated copy; use **? → Check for updates and install** inside the installed app to upgrade it.

With the page focused, press `Ctrl+S`, `⌘S`, or click **? → Download offline HTML** to save a standalone, fixed-version HTML file that works completely offline without auto-updating.

- **iPhone / iPad**: Safari → Share → Add to Home Screen → Add.
- **Android**: Chrome → ⋮ menu → Install or Add to Home screen.

## Version History

Open **?** and expand **Version history** while online to open or download earlier verified releases in isolated tabs (`history/index.json`).

## Limitations

- Estimates cover Taipower non-TOU residential progressive rates only (excludes time-of-use plans, commercial tariffs, contract capacity fees, and unmerged common-area charges).
- Shared-meter simulation assumes equal electricity usage across suites.

## Development

Requires Node.js 22.15+ (or 24+) and Git. Run from the project root:

```sh
node tools/icons.mjs --force   # regenerate app icons if needed
node tools/prepare-preview.mjs # prepare preview version & offline.html
node --test tools/verify.mjs   # run verification tests
node tools/preview.mjs         # preview at http://127.0.0.1:4173/
```

For an authorized release on clean `main`:

```sh
node tools/publish.mjs
```

## Author and License

I write under the pen name **TaiOne**, which sounds like Taiwan. If these little tools make your day a bit easier, I hope they’ll bring Taiwan a little closer to your heart.

[MIT License](LICENSE) · [Handoff](docs/HANDOFF.md) · [Rights](docs/RIGHTS.md)
