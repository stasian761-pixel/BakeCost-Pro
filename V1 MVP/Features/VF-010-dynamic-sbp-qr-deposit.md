# VF-010: Dynamic SBP Payment QR Code for Order Deposit (50%)

> **Status:** Approved for V1 MVP  
> **Date:** September 2026  
> **Section:** Features / Payments  
> **Screen Implementation:** [quote-preview-screen.md](file:///F:/Идеи%20и%20MVP/V1%20MVP/Screens/quote-preview-screen.md)  
> **Traceability from AI Docs:** F-011 (NSPK SBP QR Generator), [customer-pains-analysis.md](file:///F:/Идеи%20и%20MVP/V1%20MVP/Marketing/Pain%20CA/customer-pains-analysis.md)  

---

## 1. Concept and Value Justification (VKP and IFR)

* **Market Problem:** Up to 35% of prospective clients drop off during deposit payment when the pastry chef texts in chat: *"Please transfer 1,500 ₽ to my Sber card at 8-916-..."*. The client forgets, confuses banks, fears sending funds to an unknown individual, or hesitates to copy the card number. The pastry chef either purchases fresh strawberries and cream cheese out of their own pocket risking an unclaimed cake (direct loss of 2,000–3,500 ₽), or postpones purchasing and misses the delivery deadline.
* **Ideal Final Result (IFR):** Inside the Max estimate card ([VF-009](file:///F:/Идеи%20и%20MVP/V1%20MVP/Features/VF-009-offline-max-png-quote-generator.md)), a standardized SBP payment QR code for the exact 50% deposit amount is automatically embedded. The client points their smartphone camera at the screen — opening their banking app (Сбер, Т-Банк, Альфа, ВТБ) with the deposit sum and baker's name pre-filled. One tap completes the prepayment.

---

## 2. User Story

> **As a** pastry chef confirming an urgent order in a messaging app,  
> **I want** to issue the client a QR code with a pre-set 50% deposit amount,  
> **So that** the client pays the deposit within 2 minutes without manually copying card digits or asking bank details.

---

## 3. Payment QR Standards (Hybrid Mode: NSPK SBP + GOST R 56042-2014)

### 3.1. Mode 1 (Default): Native NSPK SBP QR / Phone Deeplink
For home pastry chefs and self-employed bakers, the baseline mode is a native transfer via NSPK SBP by phone number without entering a 20-digit bank account number:

```
sbp://pay?phone=+79991234567&amount=1925.00&message=Задаток+заказ+1042
```
or web URL `https://qr.nspk.ru/...`. Upon camera scan, the smartphone operating system offers to launch any SBP participant bank app (Сбер, Т-Банк, Альфа, ВТБ) with the pre-filled deposit sum.

### 3.2. Mode 2 (Optional): Banking GOST R 56042-2014 (`ST00012`)
For self-employed professionals or individual entrepreneurs (ИП) requiring deposits into a settlement account, settings offer a toggle «Оплата по банковским реквизитам»:

```
ST00012|Name=ИП ИВАНОВА АННА СЕРГЕЕВНА|PersonalAcc=40817810000000000000|BankName=ПАО СБЕРБАНК|BIC=044525225|Sum=192500|Purpose=Задаток заказ 1042
```

All custom user strings are sanitized (pipes `|` replaced with spaces), and SBP parameters are URL-encoded via `encodeURIComponent` to prevent parsing syntax errors in banking software.

---

## 4. Architectural Specification (TypeScript & `react-native-qrcode-svg`)

```typescript
// src/core/services/sbp-qr-generator.ts
import QRCode from 'react-native-qrcode-svg';

export interface SbpPhoneQrOptions {
  phone: string;
  depositAmountRub: number;
  orderNumber: string;
}

export interface GostQrOptions {
  masterName: string;
  bankAccount: string;
  bic: string;
  bankName: string;
  depositAmountRub: number;
  orderNumber: string;
}

/** GOST string sanitization: stripping pipe delimiters '|' and linebreaks */
function sanitizeGostField(val: string): string {
  return val.replace(/[|\r\n]/g, ' ').trim();
}

/** Mode 1: Native SBP transfer by phone number (Default) */
export function generateNativeSbpQrString(options: SbpPhoneQrOptions): string {
  const cleanPhone = options.phone.replace(/[^0-9+]/g, '');
  const amountStr = options.depositAmountRub.toFixed(2);
  const message = encodeURIComponent(`Задаток заказ #${options.orderNumber}`);
  return `sbp://pay?phone=${cleanPhone}&amount=${amountStr}&message=${message}`;
}

/** Mode 2: Banking standard GOST R 56042-2014 */
export function generateGostQrString(options: GostQrOptions): string {
  const sumKopecks = Math.round(options.depositAmountRub * 100);
  const purpose = sanitizeGostField(`Задаток заказ #${options.orderNumber}`);

  return [
    'ST00012',
    `Name=${sanitizeGostField(options.masterName)}`,
    `PersonalAcc=${sanitizeGostField(options.bankAccount)}`,
    `BankName=${sanitizeGostField(options.bankName)}`,
    `BIC=${sanitizeGostField(options.bic)}`,
    `Sum=${sumKopecks}`,
    `Purpose=${purpose}`,
  ].join('|');
}
```

---

## 5. Kitchen Ergonomics and UI Integration

* **One-Time Profile Configuration:** The pastry chef specifies bank name, phone/account number, and BIC once in settings. No repetitive setup is needed.
* **Automatic 50% Deposit Calculation:** When compiling a 3,850 ₽ estimate, the system embeds exactly **1 925 ₽** into the QR payload.
* **Card Placement:** QR code is rendered at $220 \times 220$ px with a contrasting white quiet margin, ensuring robust camera detection from 40 cm away even on budget smartphones.
* **Native Russian Banking Deeplinks & SBP Scheme Routing:** Direct bank launch buttons support Russian banking package schemes and NSPK SBP intent schemes (Alfa-Bank `ru.alfabank.oal` and `ru.alfabank.mobile.android`, Sberbank `ru.sberbank.sbol`, T-Bank `ru.tbank.mobile`, VTB `ru.vtb.mobile`, SBP schemes `bank100000000008://`, etc.). If a bank app is not installed locally on the chef's device, the app copies the phone number and offers a safe native dialog instead of redirecting through unverified mobile web pages with SSL warnings.
* **1-Tap Unified Sharing (Messengers & Email):** When the baker taps «Отправить смету» on [quote-preview-screen.md](file:///F:/Идеи%20и%20MVP/V1%20MVP/Screens/quote-preview-screen.md), the app invokes the smartphone's native OS Share Sheet (`expo-sharing`). The device automatically queries installed applications and presents all available messaging apps (WhatsApp, Telegram, Max, VK, Viber) and email clients (Gmail, Mail.ru, Yandex, Apple Mail), transmitting the graphic quote with the embedded SBP QR deposit in a single tap.

---

## 6. Acceptance Criteria

1. **AC-1:** Scanning generated QR codes via «Сбербанк Онлайн» and «Т-Банк» opens the payment transfer screen with exact deposit amount and payment purpose.
2. **AC-2:** The QR payload sum strictly equals 50% of the total dessert price (rounded to full rubles).
3. **AC-3:** QR code generation completes offline in $<15$ ms utilizing vector SVG without network roundtrips.
4. **AC-4:** Tapping «Отправить смету» triggers the smartphone's native OS Share Sheet in $<300$ ms, displaying all installed messaging apps and email clients for instant customer dispatch.

---

## 7. Related Entities

* **Quote Screen:** [quote-preview-screen.md](file:///F:/Идеи%20и%20MVP/V1%20MVP/Screens/quote-preview-screen.md)
* **Quote Generator:** [VF-009-offline-max-png-quote-generator.md](file:///F:/Идеи%20и%20MVP/V1%20MVP/Features/VF-009-offline-max-png-quote-generator.md)
* **Baker Profile:** [customer-profile.md](file:///F:/Идеи%20и%20MVP/V1%20MVP/Marketing/Customer%20profile/customer-profile.md)
* **Technical Stack:** [Develop/Stack.md](file:///F:/Идеи%20и%20MVP/V1%20MVP/Develop/Stack.md)
