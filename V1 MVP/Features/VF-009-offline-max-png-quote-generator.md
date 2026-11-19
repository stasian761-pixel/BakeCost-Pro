# VF-009: Offline Graphic Estimate Generator Max (PNG 4:5)

> **Status:** Approved for V1 MVP  
> **Date:** September 2026  
> **Section:** Features / Quote Generator  
> **Screen Implementation:** [quote-preview-screen.md](file:///F:/Идеи%20и%20MVP/V1%20MVP/Screens/quote-preview-screen.md)  
> **Traceability from AI Docs:** F-054 (Visual Estimate Compiler), F-056 (One-Tap Social Share), [customer-pains-analysis.md](file:///F:/Идеи%20и%20MVP/V1%20MVP/Marketing/Pain%20CA/customer-pains-analysis.md)  

---

## 1. Concept and Value Justification (VKP and IFR)

* **Market Problem:** According to customer research [market-signals-validation.md](file:///F:/Идеи%20и%20MVP/V1%20MVP/Marketing/Market%20search/market-signals-validation.md), traditional PDF estimates or lengthy text messages in WhatsApp and Telegram cause client friction:
  - Clients perceive PDF documents as corporate "bureaucracy" and fail to open them in 60% of cases;
  - Long itemized text listings breaking down raw gram amounts trigger bargaining: *"Why is the cream cheese so expensive? Can we do it without fresh berries?"*;
  - Composing custom visual cards in Canva takes the baker 25 to 45 minutes for every order.
* **Ideal Final Result (IFR):** Within 1 second directly on the mobile device without internet connectivity or external servers, the app generates a polished 4:5 aspect ratio graphic card (1080×1350 px). It contains an appetizing photo, layer breakdown, cake transport instructions, the 50% deposit amount, and an embedded SBP payment QR code. The customer experiences high-end service and sends the deposit within 30 seconds.

---

## 2. User Story

> **As a** pastry chef discussing an order inside a messenger chat,  
> **I want** to export a beautiful visual cake specification card with an embedded deposit payment QR in 1 click,  
> **So that** I send it straight to the customer chat, project a high-end artisanal brand image, and collect the prepayment without awkward negotiation.

---

## 3. Anatomy of the Max Quote Card (1080×1350 px)

```
┌──────────────────────────────────────────────────────────┐
│                   КОНДИТЕРСКАЯ АННЫ                      │
│                Спецификация заказа #1042                 │
├──────────────────────────────────────────────────────────┤
│                                                          │
│              [ ФОТО ТОРТА В ВЫСОКОМ КАЧЕСТВЕ ]           │
│                    (Клубничный Пломбир)                  │
│                                                          │
├──────────────────────────────────────────────────────────┤
│ Заказчик: Елена Смирнова        Дата выдачи: 14.10, 16:00│
│ Диаметр: 20 см                  Вес: 2.2 кг (±150 г)     │
├──────────────────────────────────────────────────────────┤
│ НАЧИНКА И СОСТАВ:                                        │
│ • Воздушный ванильный бисквит пропитанный пломбиром      │
│ • Сливочный крем-чиз на натуральных сливках 33%          │
│ • Ягодное конфи из спелой садовой клубники               │
│ • Декор: Живые ягоды малины и шоколадный велюр           │
├──────────────────────────────────────────────────────────┤
│ ПАМЯТКА ПО ТРАНСПОРТИРОВКЕ И ХРАНЕНИЮ:                   │
│ 🚗 Перевозить строго на ровном полу авто (не на сиденье!) │
│ ❄️ Хранить в холодильнике при температуре +2...+5°C      │
├──────────────────────────────────────────────────────────┤
│ ┌──────────────────────┐   ИТОГО К ОПЛАТЕ:     3 850 ₽  │
│ │      [ QR СБП ]      │   ЗАДАТОК 50%:        1 925 ₽  │
│ │   (Оплата задатка)   │   ───────────────────────────  │
│ │   Сканируйте банком  │   Остаток при получении: 1925 ₽│
│ └──────────────────────┘   Банк: Т-Банк / Сбербанк      │
└──────────────────────────────────────────────────────────┘
```

---

## 4. Architectural Implementation via `react-native-view-shot`

### 4.1. Generation Pipeline

The quote card renders as an offscreen React Native component with fixed dimensions and captures directly into a bitmap buffer:

```typescript
// src/core/services/quote-renderer.ts
import { captureRef } from 'react-native-view-shot';
import * as Sharing from 'expo-sharing';
import * as ImageManipulator from 'expo-image-manipulator';
import * as FileSystem from 'expo-file-system';
import { View } from 'react-native';

export async function exportQuoteImageAndShare(viewRef: React.RefObject<View>): Promise<string> {
  if (!viewRef.current) {
    throw new Error('View reference is not attached');
  }

  let uri: string;
  try {
    // 1. Attempt image capture at full 1080×1350 px resolution
    uri = await captureRef(viewRef, {
      format: 'png',
      quality: 1.0,
      result: 'tmpfile',
      width: 1080,
      height: 1350,
    });
  } catch (oomErr) {
    // OOM fallback for low-spec devices (RAM <= 2GB)
    uri = await captureRef(viewRef, {
      format: 'png',
      quality: 0.9,
      result: 'tmpfile',
      width: 864,
      height: 1080,
    });
  }

  // 2. Sanitize EXIF metadata (geolocation, hardware identifiers) for privacy
  const sanitized = await ImageManipulator.manipulateAsync(
    uri,
    [],
    { compress: 0.95, format: ImageManipulator.SaveFormat.PNG }
  );

  // 3. Clean up stale cached quotes older than 24 hours in the background
  cleanupStaleQuoteCache();

  // 4. Trigger native OS share sheet (auto-detects all installed messengers & email clients)
  if (await Sharing.isAvailableAsync()) {
    await Sharing.shareAsync(sanitized.uri, {
      mimeType: 'image/png',
      dialogTitle: 'Отправить смету заказа клиенту',
      UTI: 'public.png',
    });
  }

  return sanitized.uri;
}

async function cleanupStaleQuoteCache(): Promise<void> {
  try {
    const cacheDir = FileSystem.cacheDirectory;
    if (!cacheDir) return;
    const files = await FileSystem.readDirectoryAsync(cacheDir);
    const now = Date.now();
    for (const file of files) {
      if (file.startsWith('ReactNative-snapshot-image') || file.startsWith('ImageManipulator')) {
        const info = await FileSystem.getInfoAsync(cacheDir + file);
        if (info.exists && info.modificationTime && now - info.modificationTime * 1000 > 86400000) {
          await FileSystem.deleteAsync(cacheDir + file, { idempotent: true });
        }
      }
    }
  } catch {
    // Ignore background cache cleanup errors
  }
}
```

### 4.2. Autonomy, Security, and Performance

* **Offline Rendering:** Zero dependency on remote cloud renderers, Puppeteer instances, or Node.js microservices.
* **Privacy and EXIF Sanitization:** Complete stripping of geographical metadata and device identifiers prior to transmission to clients.
* **Compilation Speed:** Duration from tapping «Поделиться» to displaying the native OS sharing sheet is $<280$ ms.

---

## 5. Kitchen Ergonomics and Integration

* **Large Primary Share Action Button (≥56 dp):** On the preview screen [quote-preview-screen.md](file:///F:/Идеи%20и%20MVP/V1%20MVP/Screens/quote-preview-screen.md), button `[ 📤 Отправить смету ]` features a 56 dp touch target height. Tapping it invokes the smartphone's native OS Share Sheet in 1 tap, automatically displaying all installed messaging apps (WhatsApp, Telegram, Max, VK, Viber) and email clients (Gmail, Mail.ru, Yandex, Apple Mail).
* **Visual Theme Preset Switcher:** Two ready-to-use aesthetic card templates:
  - *«Светлая классика»* (Clean light background optimized for printing or bright messenger themes);
  - *«Тёмная студия»* (Deep slate-chocolate background highlighting vibrant berry textures).

---

## 6. Acceptance Criteria

1. **AC-1:** Generated bitmap maintains exact $1080 \times 1350$ px resolution without text or QR blurriness.
2. **AC-2:** Card rendering and file storage operate flawlessly in offline airplane mode without active internet.
3. **AC-3:** Embedded QR code reliably scans using any Russian banking app camera from the customer's smartphone screen.
4. **AC-4:** Tapping «Отправить смету» opens the native system share sheet showing all installed messengers and email clients in $<280$ ms without intermediate menus.

---

## 7. Related Entities

* **Quote Preview Screen:** [quote-preview-screen.md](file:///F:/Идеи%20и%20MVP/V1%20MVP/Screens/quote-preview-screen.md)
* **SBP QR Generator:** [VF-010-dynamic-sbp-qr-deposit.md](file:///F:/Идеи%20и%20MVP/V1%20MVP/Features/VF-010-dynamic-sbp-qr-deposit.md)
* **Artisanal Weight Buffer:** [VF-007-handcrafted-weight-buffer.md](file:///F:/Идеи%20и%20MVP/V1%20MVP/Features/VF-007-handcrafted-weight-buffer.md)
* **Technical Stack:** [Develop/Stack.md](file:///F:/Идеи%20и%20MVP/V1%20MVP/Develop/Stack.md)
