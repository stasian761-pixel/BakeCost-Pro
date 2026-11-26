# Screen 5.2. Client Estimate Generator with Native Share Sheet (Quote Preview)

> **Status:** Approved (V1 MVP Screen Architecture)  
> **Date:** September 2026  
> **Section:** Screens (Screen 5.2)  
> **Expo Router Route:** `app/(modals)/quote-preview.tsx` (Export Modal Sheet)  
> **Feature Specifications:**  
> * ⚙️ [VF-07: Handcrafted Weight Buffer](file:///F:/Идеи%20и%20MVP/V1%20MVP/Features/VF-007-handcrafted-weight-buffer.md)  
> * ⚙️ [VF-09: Offline Max Estimate Generator (PNG)](file:///F:/Идеи%20и%20MVP/V1%20MVP/Features/VF-009-offline-max-png-quote-generator.md)  
> * ⚙️ [VF-10: Dynamic SBP Payment QR](file:///F:/Идеи%20и%20MVP/V1%20MVP/Features/VF-010-dynamic-sbp-qr-deposit.md)  
> **Related Screens:**  
> * ➔ [Screen 3: Dessert Calculator](file:///F:/Идеи%20и%20MVP/V1%20MVP/Screens/dessert-calculator-screen.md)  
> * ➔ [Screen 4: Orders Calendar](file:///F:/Идеи%20и%20MVP/V1%20MVP/Screens/orders-calendar-screen.md)  
> * ➔ [Screen 5.3: BakeCost PRO Paywall](file:///F:/Идеи%20и%20MVP/V1%20MVP/Screens/paywall-screen.md)  
> * 📄 [Technical Stack: Develop/Stack.md](file:///F:/Идеи%20и%20MVP/V1%20MVP/Develop/Stack.md)  

---

## 1. Purpose and Screen Value

Screen 5.2 transforms unorganized messenger conversations into a **professional commercial asset**:
1. Compiles a high-end 4:5 aspect ratio graphic quote card (PNG) for instant 1-tap sharing with clients across any installed messenger (WhatsApp, Telegram, Max, VK, Viber) or email client via the native OS Share Sheet;
2. Legally shields the pastry chef against disputes: formally certifies acceptable weight variance using the exact selected dessert/order buffer (`±10 г` for pastries/cupcakes, `±50 г` for bento, `±100/150/200 г` for standard and multi-tiered cakes) and climate-controlled transport guidelines on vehicle floors;
3. Embeds an official **dynamic SBP QR code** for zero-fee 50% deposit transfers within 15 seconds inside any Russian banking app;
4. Dynamically adopts the custom bakery name configured by the pastry chef in Settings (Screen 7.1) with seamless fallback;
5. Provides a clean, focused sharing workflow for the pastry chef: all payment details (dynamic SBP QR, phone number, designated bank, recipient name) are cleanly embedded directly within the customer-facing 4:5 graphic card and structured text message, eliminating redundant self-payment buttons and ensuring seamless client scanning in any Russian banking app.

---

## 2. Interface Wireframe (ASCII)

```
┌────────────────────────────────────────────────────────┐
│ [ ✕ Закрыть ]       Смета для клиента      [ 🎨 Стиль ]│
├────────────────────────────────────────────────────────┤
│ ВЫБОР СТИЛЯ: [ [✨ Пудровый] ]  [ Минимал ]  [ Крафт ] │
├────────────────────────────────────────────────────────┤
│ ┌────────────────────────────────────────────────────┐ │
│ │ 🎂 Кондитерская «Sweet Dreams»                     │ │
│ │ КОММЕРЧЕСКАЯ СМЕТА К ЗАКАЗУ #ORD-042               │ │
│ │ ────────────────────────────────────────────────── │ │
│ │ [ 🖼 Фото торта: «Сникерс с арахисом» ]           │ │
│ │                                                    │ │
│ │ Начинка: Шоколадный шифон, крем-чиз,               │ │
│ │ соленая карамель, жареный арахис                   │ │
│ │                                                    │ │
│ │ ⚖️ РАСЧЕТ СТОИМОСТИ:                               │ │
│ │ • Базовый вес торта: 2.0 кг (буфер 1.85 – 2.15 кг) │ │
│ │   Стоимость основы:                        3 600 ₽ │ │
│ │ • Декор: арахис в карамели + топпер          360 ₽ │ │
│ │ • Фирменная эко-упаковка:                В подарок │ │
│ │ ────────────────────────────────────────────────── │ │
│ │ ИТОГО К ОПЛАТЕ:                         3 960.00 ₽ │ │
│ │ Задаток для брони даты (50%):           2 000.00 ₽ │ │
│ │ Остаток при получении:                  1 960.00 ₽ │ │
│ │ ────────────────────────────────────────────────── │ │
│ │ 🚚 ПРАВИЛА ВЫДАЧИ И ДОСТАВКИ:                      │ │
│ │ Дата: 28 сен 2026 в 15:00 (Самовывоз)              │ │
│ │ 💡 Перевозить строго на ровном полу автомобиля    │ │
│ │    с включенным кондиционером!                     │ │
│ │ ────────────────────────────────────────────────── │ │
│ │ 💳 БЫСТРАЯ ОПЛАТА ЗАДАТКА ПО СБП:                  │ │
│ │ ┌─────────┐   Перевод без комиссии:                │ │
│ │ │ █▀▀▀▀▀█ │   • Банк: Т-Банк                       │ │
│ │ │ █ ███ █ │   • Телефон: +7 (913) 456-78-90        │ │
│ │ │ █▄▄▄▄▄█ │   • Получатель: Анна С.                │ │
│ │ └─────────┘   (Отсканируйте камерой банка)         │ │
│ │ ────────────────────────────────────────────────── │ │
│ │ [ ⭐ Создано в BakeCost Pro • Убрать в PRO ]       │ │
│ └────────────────────────────────────────────────────┘ │
├────────────────────────────────────────────────────────┤
│ ══════════════ ПАНЕЛЬ ОТПРАВКИ (>=56dp) ══════════════ │
│ [ 📤 ОТПРАВИТЬ СМЕТУ ] (Основной CTA: вызов шторки ОС)  │
│ [ 📋 Скопировать текст ]    [ 💾 Сохранить PNG в фото ]│
└────────────────────────────────────────────────────────┘
```

---

## 3. Export Acceptance Criteria

* **AC-1 (Offline PNG Compilation):** The `react-native-view-shot` module compiles the graphic card at $1080 \times 1350$ px resolution in $< 300$ ms with zero internet connection required.
* **AC-2 (SBP QR Operability):** The generated NSPK standard QR code reliably triggers Russian banking apps (Сбер, Т-Банк, ВТБ, Альфа) with pre-filled phone number and exact 2,000 ₽ deposit sum.
* **AC-3 (Growth Loop Watermark):** The free tier embeds an aesthetic badge *«⭐ Создано в BakeCost Pro»* at the footer. In the PRO tier, this watermark is replaced with the pastry chef's custom artisanal branding logo.
* **AC-4 (Native OS Share Sheet in 1 Tap):** Tapping «Отправить смету» directly invokes the smartphone's native OS Share Sheet (`expo-sharing`), querying the device to automatically display all installed messaging apps (WhatsApp, Telegram, Max, VK, Viber) and email clients (Gmail, Mail.ru, Yandex, Apple Mail).
* **Stack Modules:** Implemented with [`react-native-view-shot`](file:///F:/Идеи%20и%20MVP/V1%20MVP/Develop/Stack.md) (PNG capture), [`react-native-qrcode-svg`](file:///F:/Идеи%20и%20MVP/V1%20MVP/Develop/Stack.md) + [`react-native-svg`](file:///F:/Идеи%20и%20MVP/V1%20MVP/Develop/Stack.md) (vector SBP QR), [`expo-sharing`](file:///F:/Идеи%20и%20MVP/V1%20MVP/Develop/Stack.md) (OS Share Sheet), [`expo-file-system`](file:///F:/Идеи%20и%20MVP/V1%20MVP/Develop/Stack.md) (cache management), [`expo-image`](file:///F:/Идеи%20и%20MVP/V1%20MVP/Develop/Stack.md) + [`expo-image-manipulator`](file:///F:/Идеи%20и%20MVP/V1%20MVP/Develop/Stack.md) (downsampling & EXIF privacy strip).
