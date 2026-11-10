# [F-054] «Локальный рендеринг графической сметы высокого разрешения и мульти-шеринг в мессенджер Max» (High-Res On-Device PNG ViewShot Renderer & Max Share Sheet)

> **Status:** ✅ MVP  
> **Date:** September 2026  
> **Section:** Features  
> **Target Screen:** [Screen 5.2 (Max Messenger PNG Client Quote Generator)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/quote-preview-screen.md)  
> **Platforms:** Android / iOS (Kitchen UI)  
> **Related Screens:** [Screen 4.2 (Order Details & Setup Form)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/order-edit-screen.md), [Screen 7.1 (Bakery Settings & Business Profile)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/bakery-settings-screen.md)

---

## Intent
Delivers instantaneous offline rendering of the visual quote card into a crisp high-resolution graphic asset (PNG 4:5, $1080 \times 1350$ px, 300 DPI) containing a dynamic SBP payment QR code, invoking the native operating system share sheet with prioritized Max Messenger routing (alongside Telegram, WhatsApp, and VK) to close customer bookings within 15 seconds.

---

## Flow

**Trigger:** Baker taps the high-contrast primary CTA `[ 💬 Отправить клиенту в Max ]` within the bottom action bar on [Screen 5.2](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/quote-preview-screen.md).

**Happy Path (Rendering and Dispatching to Max):**
1. **User:** taps the prominent green CTA `[ 💬 Отправить клиенту в Max ]`.
2. **System:** sets the button to loading state (`loading = true`, displays inline spinner and locks repeat taps) with tactile haptic feedback (`Haptics.impactAsync(Light)`).
3. **System:** calls the native `react-native-view-shot` module passing `quoteCanvasRef`:
   - Export format: `png`;
   - Quality: `1.0` (lossless);
   - Resolution: $1080 \times 1350$ px (4:5 vertical smartphone aspect ratio);
   - Destination: local isolated app cache directory (`FileSystem.cacheDirectory + 'quotes/ORD-089-quote.png'`).
4. **System:** compiles the graphic asset in $<300$ ms and verifies file integrity on disk.
5. **System:** prepares an accompanying structured text snippet with pricing summary and pickup date.
6. **System:** triggers `expo-sharing` (`Sharing.shareAsync(localUri, { mimeType: 'image/png', dialogTitle: 'Send Quote to Client' })`).
7. **System:** detects installed **Max Messenger** package on the device, prioritizing it in the Android Intent Chooser / iOS UIActivityViewController.
8. **User:** selects client chat inside Max Messenger and confirms sending; the quote card posts directly to the chat without compression artifacts or blurred QR codes.
9. **System:** restores CTA button state (`loading = false`) and displays a transient confirmation toast: *"Quote dispatched successfully"*.

**Error Paths:**
- Canvas capture failure (e.g. low available RAM or uninitialized textures) → System: logs diagnostic telemetry, resets loading state, and surfaces error dialog with fallback: *"Could not compile image. [ 📋 Скопировать форматированный текст ]"*.
- User dismisses or cancels system share sheet without selecting an app → System: silently resets to active state without triggering error banners.
- Max Messenger is not installed on device → System: opens the standard share sheet with other available messenger alternatives (Telegram, WhatsApp, VK, SMS) seamlessly.
- Device storage full → System: purges temporary quote cache files older than 24 hours and retries asset generation.

**Post-conditions:**
- Quote card image is transferred into the customer chat.
- Temporary PNG asset is safely stored in temporary cache with lifecycle cleanup.

---

## Preconditions
- Modal window [quote-preview.tsx](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/quote-preview-screen.md) is mounted and all remote/local images have completed memory pre-fetching (`Image.prefetch`).

---

## Acceptance Criteria
- [ ] **AC-1 (Offline Rendering Speed):** High-definition card compilation ($\ge 1080 \times 1350$ px) executes purely on-device without network latency within $\le 350$ ms.
- [ ] **AC-2 (QR Code Crispness & Scannability):** SBP QR code on the final PNG features sharp vector boundaries (minimum module width $\ge 4$ pixels) and scans reliably across Russian banking apps.
- [ ] **AC-3 (Double-Tap Debounce Guard):** Rapid repeated taps on `[ 💬 Отправить клиенту в Max ]` during active compilation are rejected (`isRendering` gate).
- [ ] **AC-4 (Native Sharing Invocation):** Sharing uses standard OS Intents (`image/png`), ensuring compatibility with Max, Telegram, WhatsApp, and VK.
- [ ] **AC-5 (Graceful Fallback on ViewShot Failure):** Should `react-native-view-shot` encounter an exception, the application remains stable and presents an immediate 1-tap text clipboard fallback.
- [ ] **AC-6 (Ergonomic CTA Dimensions):** Primary send button spans full viewport width, features high-contrast emerald styling, and provides touch target height $\ge 52$ dp.

---

## UI / UX Behavior
Screen: [AI Docs/Screens/quote-preview-screen.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/quote-preview-screen.md)
- Bottom action bar:
  `p-4 bg-white/95 dark:bg-neutral-900/95 backdrop-blur-md border-t border-neutral-200 dark:border-neutral-800 flex-col gap-3`.
  - Primary CTA `[ 💬 Отправить клиенту в Max ]`:
    `w-full h-13 bg-emerald-600 active:bg-emerald-700 text-white rounded-2xl flex-row items-center justify-center gap-2.5 font-bold shadow-lg shadow-emerald-600/25 active:scale-[0.98]`.
  - Loading State:
    `bg-emerald-700 opacity-90 cursor-not-allowed`, rendering centered white ActivityIndicator with caption *"Compiling quote card..."*.

---

## Data Contract

```typescript
export interface QuoteExportRequest {
  orderId?: string;
  theme: string;
  width: number;                       // 1080
  height: number;                      // 1350
  format: 'png';
  quality: 1.0;
  preferredApp?: 'max' | 'telegram' | 'whatsapp';
}

export interface QuoteExportResult {
  success: boolean;
  exportedFilePath?: string;           // file:///data/user/0/.../quotes/ORD-089.png
  fileSizeBytes?: number;
  renderDurationMs: number;
  sharedSuccessfully: boolean;
  errorMessage?: string;
}
```

---

## Out of Scope
- Direct background message dispatch via undocumented private messenger APIs — strictly adheres to official OS Share Sheets.
- Cloud-based Puppeteer/HTML rendering — generation is strictly performed on-device adhering to Offline-First architecture.

---

## Technical Notes
- The quote canvas container `quoteCanvasRef` must be declared with `collapsable={false}`, preventing Android View flattening optimizations prior to bitmap capture.
- QR code rendering via `react-native-qrcode-svg` must operate synchronously without unbundled external font glyphs.

---

## Related
- [`[F-011] SBP Direct Payment & Deposit Flow`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-011-sbp-deposit-flow.md)
- [`[F-047] Instant One-Tap Order-to-Max Estimate Compiler & Bridge`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-047-order-to-max-quote-compiler-bridge.md)
- [`[F-053] Quote Card Visual Themes & Custom Styler Engine`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-053-quote-card-theme-styler.md)
- [`[F-055] Structured Emojified Messenger Text Clipboard Generator`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-055-quote-structured-text-clipboard.md)
- [quote-preview-screen.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/quote-preview-screen.md)
- [Develop/Stack.md](file:///F:/Идеи%20и%20MVP/AI%20Docs/Develop/Stack.md) — Technology Stack Specification
