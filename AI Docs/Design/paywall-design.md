# Screen Design: «Экран подписки PRO» (BakeCost PRO Paywall & Tiers (Screen 7.3))

> **Status:** Approved (Frosted Kitchen Ledger Design)  
> **Date:** September 2026  
> **Section:** Design  
> **Associated Screen:** [paywall-screen.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/paywall-screen.md)  
> **Expo Router Route:** `app/(modals)/paywall.tsx` (Modal)  
> **Style:** Frosted Kitchen Ledger (Serene UI)  
> **Purpose:** Visual and component design specification for the monetization paywall: plan selection cards (Light PRO vs Max PRO), bulleted business features with sage checkmarks, and 7-day free trial CTA.

---

## 1. Art Direction & Visual Concept

The subscription screen presents genuine value for craft pastry businesses, paying for itself with the sale of a single custom cake.

- **Ambient Lighting:** Cream background `bg-background` with refined caramel-gold radiance `bg-primary/10 blur-3xl`.
- **Subscription Tier Cards:** 
  - Tier cards share a frosted aesthetic.
  - The active plan is emphasized with a warm caramel border `border-primary` and a subtle translucent tint `bg-primary/8`.
- **Feature Checklist:** Every feature item is preceded by a round checkmark `Check` in rich sage green `text-success`.

---

## 2. Component Anatomy & Layout Hierarchy

```
Paywall Modal (px-5 pb-8 space-y-4)
├── AppHeader
│   ├── BackButton (ArrowLeft)
│   └── TitleGroup: Eyebrow ("7 дней бесплатно" text-success) + Title ("BakeCost PRO")
├── Lead Text ("Больше рецептов, чистые сметы и голосовой помощник без ограничений.")
├── Tiers Selector Grid (space-y-3 mt-4)
│   ├── TierCard: Max PRO (Active: border-primary bg-primary/8 rounded-lg p-4)
│   │   ├── TopRow: Name ("Max PRO" font-display font-bold) + Price ("490 ₽ / мес" text-primary font-bold)
│   │   └── Description ("Всё в Лайт + Hands-Free голосовой ассистент без лимита" text-xs text-muted)
│   └── TierCard: Лайт PRO (Inactive: border-border bg-surface rounded-lg p-4)
│       ├── TopRow: Name ("Лайт PRO") + Price ("290 ₽ / мес")
│       └── Description ("Безлимитный склад, OCR чеков, облачный бэкап" text-xs text-muted)
├── Features List (my-5 space-y-3 text-sm)
│   ├── FeatureItem (icon: Check text-success: "Неограниченные десерты и полуфабрикаты")
│   ├── FeatureItem (icon: Check text-success: "Сметы в MAX без водяного знака")
│   ├── FeatureItem (icon: Check text-success: "Автоматический облачный бэкап в S3")
│   └── FeatureItem (icon: Check text-success: "Распознавание чеков камерой по QR")
├── Action Footer (space-y-2)
│   ├── TrialCTAButton ("Попробовать 7 дней бесплатно" h-13 bg-primary text-white with Star icon)
│   └── RestoreButton ("Восстановить покупки" Button variant="ghost" w-full text-muted-foreground)
```

---

## 3. Design Tokens & NativeWind / Tailwind Classes

- **Subscription Tier Card:**  
  `w-full rounded-lg border p-4 text-left transition-all active:scale-[0.99]`  
  Active State: `border-primary bg-primary/8 shadow-soft`  
  Inactive State: `border-border bg-surface/75`
- **Plan Title:** `font-display font-bold text-foreground`
- **Plan Price:** `font-display font-bold text-primary`
- **Feature Icon:** `size-5 text-success shrink-0`
- **Primary CTA Button:**  
  `w-full h-13 rounded-md bg-primary text-primary-foreground font-semibold text-base shadow-soft active:scale-[0.98] flex items-center justify-center gap-2`

---

## 4. Kitchen UI Ergonomics & Touch Targets

1. **Substantial Tier Cards:** 76 px height allows effortless toggling between tiers.
2. **Transparent Terms:** Clear disclaimer: *"First 7 days 0 ₽, cancel anytime via RuStore/App Store in 1 click"*.

---

## 5. UI Layout Wireframe (Serene UI Style)

```
┌──────────────────────────────────────────────────┐
│ [ ‹ ]  7 дней бесплатно                          │
│        BakeCost PRO                              │
│                                                  │
│ Больше рецептов, чистые сметы и голосовой        │
│ помощник без ограничений.                        │
│                                                  │
│ ┌──────────────────────────────────────────────┐ │
│ │ 🌟 Max PRO                      490 ₽ / мес  │ │
│ │ Всё в Лайт + режим «Hands-Free Кухня»        │ │
│ │ (Выбранный тариф: рамка карамели)            │ │
│ └──────────────────────────────────────────────┘ │
│                                                  │
│ ┌──────────────────────────────────────────────┐ │
│ │ Лайт PRO                        290 ₽ / мес  │ │
│ │ Безлимитный склад, OCR чеков, бэкап          │ │
│ └──────────────────────────────────────────────┘ │
│                                                  │
│ Преимущества версии PRO:                         │
│   ✓  Неограниченные десерты и заготовки          │
│   ✓  Сметы в MAX без водяного знака              │
│   ✓  Облачный бэкап базы данных в S3             │
│   ✓  Автоматическое сканирование чеков           │
│                                                  │
│ [ ⭐ Попробовать 7 дней бесплатно             ]  │
│ [ Восстановить ранее купленную подписку       ]  │
└──────────────────────────────────────────────────┘
```

---

## 6. Interactive States & Micro-interactions

- **Tier Switching:** Active card highlights with a warm caramel border and soft vibration `Haptics.impactAsync(Light)`.
- **Trial Activation:** Tapping the primary button initiates the native RuStore Billing / Store IAP purchase sheet.
