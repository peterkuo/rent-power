# RentPower — Taiwan Rent Electricity Auditor

**Live site:** [https://peterkuo.github.io/rent-power/](https://peterkuo.github.io/rent-power/) · **Public directory:** [More free tools](https://peterkuo.github.io/webApps/) · **Current release:** `v003 · Beta`

RentPower helps tenants in Taiwan audit landlord electricity rates (e.g., NT$5.5–7.0/kWh) against **Taipower's 6-tier progressive residential tariff** in seconds. It supports meter reading subtraction or direct kWh sliders, summer / non-summer / **cross-season day pro-ration (Jun 1 & Oct 1)**, bi-monthly vs. monthly billing cycles, shared main-meter simulations (2–8 suites), and one-tap export of **1080×1350 PNG verification cards** and ready-to-paste **LINE / Threads messages**.

## Key Features

- **Taipower 6-Tier Engine**: Defaults to the current Taipower residential non-TOU progressive schedule (effective 2025/10/01: Summer 1.78 / 2.55 / 3.80 / 5.14 / 6.44 / 8.86; Non-Summer 1.78 / 2.26 / 3.13 / 4.24 / 5.27 / 7.03) with a toggle to compare the 2024/04 legacy schedule.
- **Cross-Season Day Pro-Ration**: Switch to **Split** mode for bills crossing **Jun 1** or **Oct 1**. RentPower counts inclusive calendar days (Jun 1–Sep 30 = summer) and applies Taipower's exact pro-rata weighted tier rates, with quick presets for both transitions.
- **Instant Verdict & Boba Equivalent**: Highlights overcharges in red with percentage and boba/bento equivalents, or switches to Taipower green when a landlord's charge is fair (within NT$30).
- **Shared Main-Meter Simulator**: Test whether a whole-floor shared meter (2–8 suites with similar usage) justifies higher flat rates.
- **Dual-Style Card Studio (Canvas PNG)**: Switch between a clean **Polite Landlord Check** card and a high-contrast **Dcard / Threads Social** card, rendered offline at `1080×1350` (4:5) with Safari-safe rounded rectangle drawing and editable message copy.
- **2024/07/15 Taiwan Rental Rule Modal**: Quick legal summary covering per-kWh caps, non-metered caps, transparency duties, common-area restrictions, Consumer Protection Act Art. 56-1 penalties (NT$30k–300k, escalating to NT$50k–500k), and the 1950 hotline.
- **Defensive Reliability & Quick Share**: Versioned `localStorage` (`schemaVersion: 2`) with safe JSON fallback, a global error rescue banner (`Reset settings` / `Reload`), unified keyboard shortcuts (`?` Help, `Esc` close dialog, `Ctrl/⌘+S` download offline HTML), reduced-motion support, and a clean-URL **Share this tool** button at the top of the **?** Help dialog (never leaks meter readings).

## Languages (18 Locales)

All product calculator copy, verdicts, legal reminders, share messages, and exported PNG cards are localized across all **18 languages** (`en`, `zh-TW`, `zh-CN`, `ja`, `ko`, `es`, `pt`, `fr`, `de`, `it`, `ru`, `tr`, `ar`, `hi`, `bn`, `id`, `vi`, `th`), including RTL layout support for Arabic. Automatic mode follows the browser's primary language (or English if unsupported). The `Beta` tag remains while real-device checks (iOS/Android install, PNG save, LINE paste) are pending.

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
node tools/smoke.mjs           # run Playwright desktop/mobile smoke test (CI)
node tools/preview.mjs         # preview at http://127.0.0.1:4173/
```

For an authorized release on clean `main`:

```sh
node tools/publish.mjs
```

## Author and License

I write under the pen name **TaiOne**, which sounds like Taiwan. If these little tools make your day a bit easier, I hope they’ll bring Taiwan a little closer to your heart.

[MIT License](LICENSE) · [Handoff](docs/HANDOFF.md) · [Rights](docs/RIGHTS.md)
