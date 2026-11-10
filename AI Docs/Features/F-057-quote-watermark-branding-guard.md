# [F-057] «Управление виральным водяным знаком и авторским брендингом кондитера» (Watermark Viral Growth Loop & PRO Custom Branding Shield)

> **Status:** ✅ MVP  
> **Date:** September 2026  
> **Section:** Features  
> **Target Screen:** [Screen 5.2 (Max Messenger PNG Client Quote Generator)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/quote-preview-screen.md)  
> **Platforms:** Android / iOS (Kitchen UI)  
> **Related Screens:** [Screen 7.1 (Bakery Settings & Business Profile)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/bakery-settings-screen.md), [Screen 7.3 (BakeCost PRO Subscription Paywall)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/paywall-screen.md)

---

## Intent
Drives organic viral top-of-funnel customer acquisition on the Free tier via a tasteful promo badge embedded on client quotes with seamless deep-linking to Paywall [Screen 7.3], while ensuring paid BakeCost PRO subscribers enjoy complete watermark removal and customized baker branding (custom logo, studio title, signature slogan, and dedicated Max channel link).

---

## Flow

**Trigger:** Initial render of quote preview on [Screen 5.2](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/quote-preview-screen.md) or baker tapping the interactive promo watermark badge on screen.

**Happy Path 1 (Free Tier — Viral Promo Badge & Paywall Handoff):**
1. **User:** does not possess an active PRO subscription (`isProSubscription = false`) and opens quote preview.
2. **System:** renders an elegant discreet badge at the base of the card canvas: *«⭐ Создано в BakeCost Pro • Убрать в PRO»*.
3. **User:** taps the promo badge directly on the phone display.
4. **System:** triggers immediate transition to the subscription Paywall [Screen 7.3](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/paywall-screen.md) spotlighting the feature benefit: *"Remove watermark and stamp your own logo on client quotes"*.
5. **User:** completes PRO subscription upgrade and returns to quote preview.
6. **System:** reactively observes active subscription state (`isProSubscription = true`), immediately unmounts the watermark badge, and displays the baker's custom logo and studio handle configured in [Screen 7.1](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/bakery-settings-screen.md).

**Happy Path 2 (PRO Tier — Personalized Studio Branding):**
1. **User:** holds active PRO subscription (`isProSubscription = true`).
2. **System:** completely omits any BakeCost Pro branding from the canvas and text clipboard.
3. **System:** positions the baker's custom uploaded studio logo (`bakeryLogoUri`) and brand title ("Sweet Dreams Pastry") in the card header.
4. **System:** populates the card footer with custom baker contact links or their verified Max Messenger channel handle.

**Error Paths:**
- Free tier user attempts to toggle off watermark switch in `[ ⚙️ Style ]` sheet → System: displays locked toggle with padlock icon and prompt: *"Available on PRO plan"*, tapping transitions to [Screen 7.3 Paywall](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/paywall-screen.md).
- PRO subscriber has a missing or unreadable local logo image file → System: renders an elegant geometric circle monogram featuring initial letters of the bakery name in the active theme font.
- PRO subscription expires while baking in an offline kitchen → System: grants a 72-hour offline grace period retaining personalized branding until next online licensing sync.

**Post-conditions:**
- Compiled quote showcases either organic viral acquisition branding (Free tier) or bespoke professional pastry studio identity (PRO tier).

---

## Preconditions
- Subscription status initialized from SQLite local persistence (`settings.is_pro_active`).

---

## Acceptance Criteria
- [ ] **AC-1 (Free Tier Promo Badge Enforcement):** When `isProSubscription = false`, the quote card canvas strictly displays the promo badge *«⭐ Создано в BakeCost Pro • Убрать в PRO»*.
- [ ] **AC-2 (Tamper-Proof Free Watermark):** Watermark visibility cannot be disabled via style customizer on the Free tier.
- [ ] **AC-3 (Interactive In-App Paywall Trigger):** Tapping the watermark badge within the preview UI navigates directly to [Screen 7.3 Paywall](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/paywall-screen.md) with `source=quote_watermark`.
- [ ] **AC-4 (Complete PRO Clean Removal):** Upon PRO activation, third-party app branding is thoroughly eradicated from both PNG bitmaps and clipboard text output.
- [ ] **AC-5 (Custom Studio Identity Placement):** On PRO tier, custom logo and brand title from [Screen 7.1](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/bakery-settings-screen.md) are auto-scaled and rendered within a balanced 1:1 header container.
- [ ] **AC-6 (Monogram Fallback):** If a PRO baker has not uploaded an image logo, a themed typography monogram is generated dynamically.

---

## UI / UX Behavior
Screen: [AI Docs/Screens/quote-preview-screen.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/quote-preview-screen.md)
- Bottom of canvas layout:
  - Free Badge:
    `self-center mt-2 px-3 py-1.5 rounded-full bg-neutral-100 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 flex-row items-center gap-1.5 active:opacity-70`.
    - Text: `text-[11px] font-medium text-neutral-600 dark:text-neutral-400`.
  - PRO Footer:
    `w-full pt-2 border-t border-dashed border-neutral-300 dark:border-neutral-700 flex-row justify-between items-center text-xs text-neutral-500`.

---

## Data Contract

```typescript
export interface QuoteBrandingModel {
  isProSubscription: boolean;
  bakeryName: string;
  bakeryLogoUri?: string;
  bakerySlogan?: string;
  socialOrMaxHandle?: string;
  watermarkText: string;              // "⭐ Crafted with BakeCost Pro"
  showWatermark: boolean;             // !isProSubscription
}

export interface BrandingClickEvent {
  source: 'quote_watermark_click';
  currentOrderId?: string;
}
```

---

## Out of Scope
- Third-party banner advertising or Google AdMob overlays on customer quotes — strictly limited to product attribution or baker branding.
- In-app vector graphics editor or logo maker — bakers upload pre-existing image assets via Screen 7.1.

---

## Technical Notes
- Subscription status is cached locally within SQLite, guaranteeing uninterrupted branding behavior during kitchen offline sessions.
- In the compiled PNG bitmap, the promo badge is rendered as static raster pixels without active touch targets, prompting viewers to discover the application in mobile app stores.

---

## Related
- [`[F-047] Instant One-Tap Order-to-Max Estimate Compiler & Bridge`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-047-order-to-max-quote-compiler-bridge.md)
- [`[F-054] High-Res On-Device PNG ViewShot Renderer & Max Share Sheet`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-054-quote-viewshot-png-max-share.md)
- [quote-preview-screen.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/quote-preview-screen.md)
- [paywall-screen.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/paywall-screen.md)
- [bakery-settings-screen.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/bakery-settings-screen.md)
