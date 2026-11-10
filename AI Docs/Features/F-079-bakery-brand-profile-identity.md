# [F-079] «Визитная карточка кондитерской, аватар и параметры бренда» (Bakery Brand Profile, Avatar & Identity Hub)

> **Status:** ✅ MVP  
> **Date:** September 2026  
> **Section:** Features  
> **Target Screen:** [Screen 7.1 (Bakery Settings Hub)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/bakery-settings-screen.md)  
> **Platforms:** Android / iOS (Kitchen UI)  
> **Related Screens:** [Screen 5.2 (Max Customer Quote Generator)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/quote-preview-screen.md), [Screen 4.2 (Order Edit Screen)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/order-edit-screen.md), [Screen 0.1 (Onboarding & Auth)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/onboarding-auth-screen.md)

---

## Intent
Enables pastry artisans to configure and update their public studio brand identity (logo/avatar, bakery name, chef name, and operating city) with reactive local auto-saving and seamless injection into Max customer quotes [Screen 5.2], order invoices [Screen 4.2], and custom branding assets.

---

## Flow

**Trigger 1:** Opening [Screen 7.1] and modifying the text fields for bakery title, pastry chef name, or operating city.  
**Trigger 2:** Tapping on the bakery logo/avatar element in Block 1 of [Screen 7.1].

**Happy Path 1 (Updating Brand Text Attributes):**
1. **User:** taps the "Bakery Name" input and enters *«Sweet Dreams Bakery»*.
2. **User:** updates baker name (*«Мария Васильева»*) and city (*«г. Москва»*).
3. **System:** reactively validates the input (name length between 2 and 50 characters) and executes a background auto-save to the local SQLite `settings` table and Zustand state with a 400ms debounce.
4. **System:** renders a discreet `[ ✓ Сохранено ]` status badge alongside the card header.

**Happy Path 2 (Uploading / Replacing Studio Logo):**
1. **User:** taps the circular $56 \times 56$ dp avatar container equipped with a camera badge.
2. **System:** displays a native Action Sheet providing options: `[ 📷 Сделать фото ]`, `[ 🖼 Выбрать из галереи ]`, `[ ✕ Удалить фото ]` (if a logo is currently set).
3. **User:** selects `[ 🖼 Выбрать из галереи ]` and picks an image file.
4. **System:** presents an integrated cropping tool locked to a 1:1 aspect ratio.
5. **User:** confirms the cropped square framing.
6. **System:** resizes the image to a maximum resolution of $512 \times 512$ px, compresses it into JPEG format (85% quality, file size $\le 120$ KB), writes it to the app's sandboxed storage at `${FileSystem.documentDirectory}/branding/logo.jpg`, and updates `logoUri` in the database.
7. **System:** triggers haptic feedback `Haptics.notificationAsync(Success)` and immediately updates the avatar view.

**Error Paths:**
- Camera or gallery permissions denied by user $\rightarrow$ System: presents an informative toast: *«Для выбора логотипа требуется доступ к фотогалерее»* with a direct shortcut to OS App Settings.
- Corrupted or unsupported image file selected $\rightarrow$ System: rejects the file with an inline alert: *«Не удалось загрузить изображение. Выберите файл JPG или PNG»*.
- Blank bakery name input $\rightarrow$ System: does not crash or block navigation, substituting a neutral fallback *«Моя Кондитерская»* during quote generation.
- Device storage full during disk write $\rightarrow$ System: preserves text attributes in SQLite and gracefully reverts the avatar to the default monogram with a notification: *«Недостаточно места на диске устройства»*.

**Post-conditions:**
- Updated brand attributes (`bakeryName`, `bakerName`, `city`, `logoUri`) are persisted in SQLite.
- Subsequent visits to [Screen 5.2] automatically display the updated brand name and logo in graphic estimate cards.

---

## Preconditions
- Screen 7.1 is active in the application.

---

## Acceptance Criteria
- [ ] **AC-1 (Frictionless Auto-Save):** Any modification to bakery name, baker name, or city persists automatically without requiring a manual «Save» button.
- [ ] **AC-2 (Native Image Picker Integration):** Fully supports taking photos via camera and selecting existing files from photo library with a square 1:1 crop box.
- [ ] **AC-3 (On-Device Image Compression):** Uploaded avatars are resized to $\le 512 \times 512$ px with file size capped at $\le 150$ KB to preserve storage and maximize rendering speed.
- [ ] **AC-4 (Graceful Monogram Fallback):** If no custom logo has been selected, the UI displays a clean gradient avatar displaying the two leading initials of the bakery title (e.g. "SD").
- [ ] **AC-5 (End-to-End Quotation Sync):** Updated values of `bakeryName` and `logoUri` become instantly available across the entire app without requiring a reboot (e.g. in [Screen 5.2] quote header and [Screen 4.2] order card).
- [ ] **AC-6 (Kitchen Ergonomics):** The avatar touch target spans at least $56 \times 56$ dp with an accessible camera badge located in the lower-right corner.

---

## UI / UX Behavior
Screen: [AI Docs/Screens/bakery-settings-screen.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/bakery-settings-screen.md)
- Section 1: Bakery Brand Profile Card (Block 4.1):
  - Card container: `flex-row items-center p-4 rounded-2xl bg-white dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 shadow-sm`.
  - Avatar wrapper: `w-14 h-14 rounded-full bg-primary-100 dark:bg-primary-950/60 border-2 border-primary-500 overflow-hidden relative items-center justify-center`.
  - Camera badge: `absolute bottom-0 right-0 w-5 h-5 rounded-full bg-primary-600 text-white items-center justify-center`.
  - Text inputs: `text-base font-semibold text-neutral-900 dark:text-neutral-100 bg-transparent border-b border-transparent focus:border-primary-500`.

---

## Data Contract

```typescript
export interface BakeryBrandProfileDTO {
  bakeryName: string;                 // "Sweet Dreams Bakery"
  bakerName: string;                  // «Мария Васильева»
  city: string;                       // «г. Москва»
  logoUri?: string;                   // "file:///data/user/0/.../branding/logo.jpg"
  monogramFallback: string;           // "SD"
  updatedAt: string;                  // ISO 8601
}

export interface UpdateBrandProfileRequest {
  bakeryName?: string;
  bakerName?: string;
  city?: string;
  logoBase64OrUri?: string;
}

export interface BrandProfileResponse {
  success: boolean;
  profile: BakeryBrandProfileDTO;
  error?: string;
}
```

---

## Out of Scope
- SBP Fast Payment banking details setup — handled under [F-011].
- Production labor rate and overhead expense presets — handled under [F-012].
- Promotional watermark suppression on client quotes — handled under [F-057].

---

## Technical Notes
- Stored on-device via `expo-file-system` and compressed using `expo-image-manipulator`.
- Auto-save persists to SQLite `settings` table with concurrent updates dispatched to the `useBakerySettingsStore` Zustand store.
- Photo removal triggers disk file deletion to eliminate storage leaks.

---

## Related
- [`[F-001] Multi-Provider Auth & Guest Mode`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-001-multi-auth-guest-mode.md)
- [`[F-002] Bakery Setup Wizard & Cost Calibration`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-002-bakery-setup-wizard.md)
- [`[F-057] Watermark Viral Growth Loop & PRO Custom Branding Shield`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-057-quote-watermark-branding-guard.md)
- [Screen 7.1 (Bakery Settings Hub)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/bakery-settings-screen.md)
- [Screen 5.2 (Max Customer Quote Generator)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/quote-preview-screen.md)
