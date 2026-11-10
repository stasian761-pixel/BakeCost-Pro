# Task 13: Max Graphic Quote Generator, Vector SBP QR & Branded Themes

> **Status:** Ready for Implementation  
> **Date:** October 2026  
> **Section:** Develop / Tasks (AI Docs)  
> **Purpose:** Implement Screen 5.2 (`app/(modals)/quote-preview.tsx`): the commercial customer estimate engine producing offline 4:5 PNG graphic cards ($1080 \times 1350$ px) in $< 280$ ms via `react-native-view-shot`, vector NSPK/SBP QR codes at 300 DPI, 3 designer visual themes (Powder Rose, Minimal, Craft), photo album saving to «BakeCost» via `expo-media-library`, formatted text clipboard export, and tier branding guard (Watermark vs Custom Logo).  
> **Related Documents:**  
> * 📄 [Screen Specification (Screen 5.2): Screens/quote-preview-screen.md](file:///F:/Идеи%20и%20MVP/AI%20Docs/Screens/quote-preview-screen.md)  
> * 📄 [PRD F-053 (Quote Card Theme Styler): Features/F-053-quote-card-theme-styler.md](file:///F:/Идеи%20и%20MVP/AI%20Docs/Features/F-053-quote-card-theme-styler.md)  
> * 📄 [PRD F-054 (ViewShot PNG Max Share): Features/F-054-quote-viewshot-png-max-share.md](file:///F:/Идеи%20и%20MVP/AI%20Docs/Features/F-054-quote-viewshot-png-max-share.md)  
> * 📄 [PRD F-055 (Structured Text Clipboard): Features/F-055-quote-structured-text-clipboard.md](file:///F:/Идеи%20и%20MVP/AI%20Docs/Features/F-055-quote-structured-text-clipboard.md)  
> * 📄 [PRD F-056 (Media Gallery Album Save): Features/F-056-quote-media-gallery-save.md](file:///F:/Идеи%20и%20MVP/AI%20Docs/Features/F-056-quote-media-gallery-save.md)  
> * 📄 [PRD F-057 (Watermark & Branding Guard): Features/F-057-quote-watermark-branding-guard.md](file:///F:/Идеи%20и%20MVP/AI%20Docs/Features/F-057-quote-watermark-branding-guard.md)  
> * 📄 [Technical Stack Specification: Develop/Stack.md](file:///F:/Идеи%20и%20MVP/AI%20Docs/Develop/Stack.md)  

---

## 1. Goal & Business Context

In the modern Russian custom cake market, deal closures happen predominantly inside direct messenger dialogs: **Max**, Telegram, WhatsApp, and VK.

When a client inquires about ordering a celebration cake, typical baker communication suffers from severe friction:
1. **Messy Text Dumps:** The pastry chef types fragmented messages with typos (*«торт будет примерно 2-2.5 кг, начинка сникерс, по цене где-то 4000 плюс декор рублей 600, предоплату на сбер по номеру...»*). Clients perceive this as unprofessional and delay making payments;
2. **Payment Hesitation:** Customers must manually copy phone numbers, switch banking apps, select the right bank, and verify the recipient's name, often dropping off during the process;
3. **Weight Discrepancy Disputes:** When the final cake weighs $2.2$ kg instead of $2.0$ kg, clients dispute the final invoice unless a technological tolerance buffer ($\pm 150$ g) was established upfront in a formal graphic estimate.

The mission of Task 13 is to implement the **Max Branded Graphic Quote Generator** (Screen 5.2):
- Offscreen compilation of a high-resolution 4:5 portrait card ($1080 \times 1350$ px) in under 280 ms using `react-native-view-shot`;
- 3 elegant confectionery styling themes: **Powder Rose** (gentle wedding/pastel), **Minimal** (clean Scandinavian monochrome), and **Craft** (warm artisan bakery tones);
- Sharp vector NSPK/SBP payment QR code generated via `react-native-qrcode-svg` (300 DPI, scannable directly from screens or photos);
- 1-tap dispatch to the native OS Share Sheet via `expo-sharing` targeting Max messenger;
- Direct export into the device photo library under the dedicated album «BakeCost» via `expo-media-library`;
- 1-tap clipboard copying of formatted text with emojis;
- Automated watermark branding guard: subtle *«Создано в BakeCost Pro»* badge on Free tier vs custom bakery brand logo on PRO tier.

---

## 2. Architectural Solution & Technical Specification

```mermaid
flowchart TD
    subgraph DATA_SOURCE ["Order & Bakery Data Source"]
        ORDER["Order Details (Title, Weight, Date, Decor)"]
        PAYMENT["SBP Profile (Phone, Bank, Beneficiary, Deposit 50%)"]
        PRO_TIER["Subscription Tier Guard (Free / PRO)"]
    end

    subgraph CARD_RENDER ["Graphic Card Render Engine"]
        THEMES["Theme Provider (Powder Rose / Minimal / Craft)"]
        QR["react-native-qrcode-svg (Vector 300 DPI NSPK Payload)"]
        WATERMARK["Branding Guard (BakeCost Badge vs Custom Logo)"]
        VIEWSHOT["react-native-view-shot (Offscreen PNG 1080x1350)"]
    end

    subgraph EXPORT_OUTPUT ["Export Channels"]
        SHARE["expo-sharing (System Share Sheet to Max / Telegram)"]
        MEDIA["expo-media-library (Save to Album 'BakeCost')"]
        CLIP["expo-clipboard (Formatted Text Payload)"]
    end

    ORDER & PAYMENT --> THEMES
    PAYMENT --> QR
    PRO_TIER --> WATERMARK
    THEMES & QR & WATERMARK --> VIEWSHOT
    VIEWSHOT --> SHARE
    VIEWSHOT --> MEDIA
    ORDER & PAYMENT --> CLIP
```

---

### 2.1. SBP QR Code Payload Specification (NSPK Standard)

To enable Russian mobile banking apps (T-Bank, Sber, VTB, Alfa-Bank) to process payments instantly, the QR code encodes a standard NSPK Fast Payment System deep link payload or structured payment URI:

$$\text{qrPayload} = \text{https://qr.nspk.ru/AD1000} \dots \quad \text{or standard SBP transfer string}$$

```typescript
// src/services/quote/sbpPayloadBuilder.ts

export interface SbpPaymentDetails {
  phoneNumber: string; // e.g. +79991234567
  bankName: string; // e.g. "Т-Банк"
  recipientName: string; // e.g. "Анна Сергеевна М."
  depositAmountRub: number;
  orderNumber: string;
}

export class SbpPayloadBuilder {
  static generateQrPayload(details: SbpPaymentDetails): string {
    // Format Russian phone number removing non-digits
    const cleanPhone = details.phoneNumber.replace(/\D/g, '');
    
    // Construct standard Russian SBP transfer URL payload
    return `https://qr.nspk.ru/transfer?phone=${cleanPhone}&amount=${details.depositAmountRub}&purpose=${encodeURIComponent(
      `Задаток заказ ${details.orderNumber}`
    )}`;
  }

  static formatClipboardSnippet(details: SbpPaymentDetails, totalAgreedPriceRub: number): string {
    return (
      `💳 Реквизиты для внесения задатка по СБП:\n\n` +
      `• Сумма задатка (50%): ${details.depositAmountRub} ₽ (из ${totalAgreedPriceRub} ₽)\n` +
      `• Номер телефона: ${details.phoneNumber}\n` +
      `• Банк-получатель: ${details.bankName}\n` +
      `• Получатель: ${details.recipientName}\n\n` +
      `Пожалуйста, отправьте чек или скриншот перевода в ответном сообщении для фиксации даты в календаре!`
    );
  }
}
```

---

### 2.2. Visual Theme Configurations

```typescript
// src/services/quote/quoteThemes.ts

export type QuoteThemeId = 'powder_rose' | 'minimal' | 'craft';

export interface QuoteThemeConfig {
  id: QuoteThemeId;
  name: string;
  backgroundColor: string;
  cardBackground: string;
  primaryTextColor: string;
  secondaryTextColor: string;
  accentColor: string;
  borderColor: string;
  badgeBackground: string;
  badgeTextColor: string;
}

export const QUOTE_THEMES: Record<QuoteThemeId, QuoteThemeConfig> = {
  powder_rose: {
    id: 'powder_rose',
    name: 'Powder Rose (Свадебный / Нежный)',
    backgroundColor: '#FFF5F5',
    cardBackground: '#FFFFFF',
    primaryTextColor: '#4A1D24',
    secondaryTextColor: '#8C5E65',
    accentColor: '#D97788',
    borderColor: '#FED7DC',
    badgeBackground: '#FCE7EB',
    badgeTextColor: '#9F2A42',
  },
  minimal: {
    id: 'minimal',
    name: 'Minimal (Скандинавский монохром)',
    backgroundColor: '#FAFAFA',
    cardBackground: '#FFFFFF',
    primaryTextColor: '#18181B',
    secondaryTextColor: '#71717A',
    accentColor: '#09090B',
    borderColor: '#E4E4E7',
    badgeBackground: '#F4F4F5',
    badgeTextColor: '#27272A',
  },
  craft: {
    id: 'craft',
    name: 'Craft (Крафтовая кондитерская)',
    backgroundColor: '#FDFBF7',
    cardBackground: '#FFFFFF',
    primaryTextColor: '#3E2723',
    secondaryTextColor: '#795548',
    accentColor: '#B45309',
    borderColor: '#EFEBE9',
    badgeBackground: '#F5EBE6',
    badgeTextColor: '#5D4037',
  },
};
```

---

### 2.3. Printable Graphic Card Component

The printable estimate card is rendered at $1080 \times 1350$ px (4:5 aspect ratio). It encapsulates all order details, weight tolerances, packaging, and the SBP QR code:

```tsx
// src/components/quote/PrintableQuoteCard.tsx
import React from 'react';
import { View, Text } from 'react-native';
import QRCode from 'react-native-qrcode-svg';
import { Image } from 'expo-image';
import { QuoteThemeConfig } from '@/services/quote/quoteThemes';
import { SbpPaymentDetails } from '@/services/quote/sbpPayloadBuilder';

export interface PrintableQuoteData {
  orderNumber: string;
  clientName: string;
  dessertTitle: string;
  photoUri?: string | null;
  dueDateFormatted: string;
  targetWeightKg: number;
  weightBufferG: number;
  pricePerKgRub: number;
  decorSubtotalRub: number;
  decorDescription?: string;
  totalAgreedPriceRub: number;
  depositAmountRub: number;
  qrPayload: string;
  sbpDetails: SbpPaymentDetails;
  isProUser: boolean;
  bakeryName: string;
  bakeryLogoUri?: string | null;
}

interface Props {
  data: PrintableQuoteData;
  theme: QuoteThemeConfig;
}

export const PrintableQuoteCard: React.FC<Props> = ({ data, theme }) => {
  return (
    <View
      style={{
        width: 1080,
        height: 1350,
        backgroundColor: theme.backgroundColor,
        padding: 56,
        justifyContent: 'space-between',
      }}
    >
      {/* Header Bar */}
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
        <View>
          <Text style={{ fontSize: 40, fontWeight: '900', color: theme.primaryTextColor }}>
            {data.isProUser && data.bakeryName ? data.bakeryName : 'BakeCost Studio'}
          </Text>
          <Text style={{ fontSize: 22, color: theme.secondaryTextColor, marginTop: 4 }}>
            Смета на заказ {data.orderNumber} • {data.dueDateFormatted}
          </Text>
        </View>

        <View
          style={{
            backgroundColor: theme.badgeBackground,
            paddingVertical: 10,
            paddingHorizontal: 20,
            borderRadius: 16,
          }}
        >
          <Text style={{ fontSize: 20, fontWeight: '700', color: theme.badgeTextColor }}>
            Для: {data.clientName}
          </Text>
        </View>
      </View>

      {/* Main Content Body */}
      <View
        style={{
          backgroundColor: theme.cardBackground,
          borderRadius: 36,
          padding: 44,
          borderWidth: 2,
          borderColor: theme.borderColor,
          flexDirection: 'row',
          shadowColor: '#000',
          shadowOffset: { width: 0, height: 10 },
          shadowOpacity: 0.05,
          shadowRadius: 20,
        }}
      >
        {/* Dessert Thumbnail */}
        {data.photoUri && (
          <Image
            source={{ uri: data.photoUri }}
            style={{ width: 260, height: 260, borderRadius: 24, marginRight: 36 }}
            contentFit="cover"
          />
        )}

        <View style={{ flex: 1, justifyContent: 'center' }}>
          <Text style={{ fontSize: 34, fontWeight: '800', color: theme.primaryTextColor }}>
            {data.dessertTitle}
          </Text>
          <Text style={{ fontSize: 22, color: theme.secondaryTextColor, marginTop: 10 }}>
            Расчетный вес: {data.targetWeightKg.toFixed(2)} кг (допустимое отклонение ±{data.weightBufferG} г)
          </Text>

          {/* Pricing Itemization */}
          <View style={{ marginTop: 20, borderTopWidth: 1, borderColor: theme.borderColor, paddingTop: 16 }}>
            <Text style={{ fontSize: 22, color: theme.primaryTextColor }}>
              • Базовый торт: {data.pricePerKgRub} ₽/кг × {data.targetWeightKg.toFixed(2)} кг ={' '}
              <Text style={{ fontWeight: '700' }}>
                {Math.round(data.pricePerKgRub * data.targetWeightKg)} ₽
              </Text>
            </Text>
            {data.decorSubtotalRub > 0 && (
              <Text style={{ fontSize: 22, color: theme.primaryTextColor, marginTop: 6 }}>
                • Индивидуальный декор: <Text style={{ fontWeight: '700' }}>{data.decorSubtotalRub} ₽</Text>{' '}
                {data.decorDescription && `(${data.decorDescription})`}
              </Text>
            )}
            <Text style={{ fontSize: 20, color: theme.secondaryTextColor, marginTop: 6 }}>
              • Премиальная упаковка: Включена в стоимость 🎁
            </Text>
          </View>
        </View>
      </View>

      {/* Payment & SBP QR Section */}
      <View
        style={{
          backgroundColor: theme.cardBackground,
          borderRadius: 36,
          padding: 40,
          borderWidth: 2,
          borderColor: theme.borderColor,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        <View style={{ flex: 1, marginRight: 30 }}>
          <Text style={{ fontSize: 22, fontWeight: '700', color: theme.secondaryTextColor }}>
            ИТОГОВАЯ СТОИМОСТЬ:
          </Text>
          <Text style={{ fontSize: 54, fontWeight: '900', color: theme.accentColor, marginVertical: 6 }}>
            {data.totalAgreedPriceRub} ₽
          </Text>

          <View style={{ marginTop: 12 }}>
            <Text style={{ fontSize: 24, fontWeight: '800', color: theme.primaryTextColor }}>
              Задаток 50%: {data.depositAmountRub} ₽
            </Text>
            <Text style={{ fontSize: 20, color: theme.secondaryTextColor, marginTop: 4 }}>
              СБП: {data.sbpDetails.phoneNumber} • {data.sbpDetails.bankName}
            </Text>
            <Text style={{ fontSize: 18, color: theme.secondaryTextColor }}>
              Получатель: {data.sbpDetails.recipientName}
            </Text>
          </View>
        </View>

        {/* Vector 300 DPI SBP QR */}
        <View
          style={{
            padding: 18,
            backgroundColor: '#FFFFFF',
            borderRadius: 24,
            borderWidth: 2,
            borderColor: theme.borderColor,
            alignItems: 'center',
          }}
        >
          <QRCode
            value={data.qrPayload}
            size={180}
            color="#000000"
            backgroundColor="#FFFFFF"
            logo={require('@/assets/images/sbp_logo_small.png')}
            logoSize={40}
            logoBackgroundColor="#FFFFFF"
            logoMargin={4}
            logoBorderRadius={8}
          />
          <Text style={{ fontSize: 14, fontWeight: '800', color: '#1E293B', marginTop: 10 }}>
            ОПЛАТА ПО СБП
          </Text>
        </View>
      </View>

      {/* Weight Tolerance Disclaimer & Watermark */}
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
        <Text style={{ fontSize: 16, color: theme.secondaryTextColor, flex: 1, marginRight: 20 }}>
          ⚖️ Кондитерские изделия ручной работы имеют технологическую погрешность по весу ±150 г. Окончательный
          расчет производится по фактическому весу готового десерта.
        </Text>

        {/* Branding Guard (F-057) */}
        {!data.isProUser ? (
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <Text style={{ fontSize: 16, fontWeight: '700', color: theme.secondaryTextColor }}>
              Смета создана в BakeCost Pro
            </Text>
          </View>
        ) : (
          <Text style={{ fontSize: 16, fontWeight: '700', color: theme.accentColor }}>
            ⭐ Сертифицированная кондитерская
          </Text>
        )}
      </View>
    </View>
  );
};
```

---

### 2.4. Export Pipeline Controller (Screen 5.2 Modal)

```tsx
// app/(modals)/quote-preview.tsx
import React, { useRef, useState } from 'react';
import { View, Text, TouchableOpacity, ScrollView, Alert } from 'react-native';
import ViewShot from 'react-native-view-shot';
import * as Sharing from 'expo-sharing';
import * as MediaLibrary from 'expo-media-library';
import * as Clipboard from 'expo-clipboard';
import * as Haptics from 'expo-haptics';
import { Share2, Download, Copy, Palette } from 'lucide-react-native';
import { PrintableQuoteCard, PrintableQuoteData } from '@/components/quote/PrintableQuoteCard';
import { QUOTE_THEMES, QuoteThemeId } from '@/services/quote/quoteThemes';
import { SbpPayloadBuilder } from '@/services/quote/sbpPayloadBuilder';

export default function QuotePreviewScreen() {
  const viewShotRef = useRef<ViewShot>(null);
  const [activeThemeId, setActiveThemeId] = useState<QuoteThemeId>('powder_rose');

  const quoteData: PrintableQuoteData = {
    orderNumber: '#1042',
    clientName: 'Елена Воронина',
    dessertTitle: 'Торт «Малиновый бархат»',
    photoUri: null,
    dueDateFormatted: '18 октября, 14:00',
    targetWeightKg: 2.2,
    weightBufferG: 150,
    pricePerKgRub: 2200,
    decorSubtotalRub: 650,
    decorDescription: 'Свежая малина и розмарин',
    totalAgreedPriceRub: 5490,
    depositAmountRub: 2745,
    qrPayload: 'https://qr.nspk.ru/test-sbp-bakecost',
    sbpDetails: {
      phoneNumber: '+7 (999) 000-00-00',
      bankName: 'Т-Банк',
      recipientName: 'Анна Сергеевна М.',
      depositAmountRub: 2745,
      orderNumber: '#1042',
    },
    isProUser: false, // Free tier: shows BakeCost watermark
    bakeryName: 'Pastry Lab',
  };

  const handleShareToMessenger = async () => {
    try {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      if (!viewShotRef.current?.capture) return;

      const uri = await viewShotRef.current.capture();
      await Sharing.shareAsync(uri, {
        mimeType: 'image/png',
        dialogTitle: 'Отправить смету клиенту в Max / WhatsApp',
        UTI: 'public.png',
      });
    } catch (e) {
      Alert.alert('Ошибка экспорта', 'Не удалось отправить смету.');
    }
  };

  const handleSaveToPhotoAlbum = async () => {
    try {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      const { status } = await MediaLibrary.requestPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Доступ запрещен', 'Предоставьте доступ к галерее для сохранения сметы.');
        return;
      }

      if (!viewShotRef.current?.capture) return;
      const uri = await viewShotRef.current.capture();
      const asset = await MediaLibrary.createAssetAsync(uri);
      await MediaLibrary.createAlbumAsync('BakeCost', asset, false);
      Alert.alert('Сохранено!', 'Смета успешно сохранена в альбом «BakeCost».');
    } catch (e) {
      Alert.alert('Ошибка сохранения', 'Не удалось сохранить фото в галерею.');
    }
  };

  const handleCopyFormattedText = async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    const snippet = SbpPayloadBuilder.formatClipboardSnippet(
      quoteData.sbpDetails,
      quoteData.totalAgreedPriceRub
    );
    await Clipboard.setStringAsync(snippet);
    Alert.alert('Скопировано!', 'Текстовые реквизиты скопированы в буфер обмена.');
  };

  return (
    <View className="flex-1 bg-neutral-900">
      {/* Theme Picker Chips */}
      <View className="p-4 bg-neutral-800 border-b border-neutral-700 flex-row justify-between items-center">
        <View className="flex-row items-center">
          <Palette size={16} color="#F59E0B" className="mr-1.5" />
          <Text className="text-sm font-bold text-white">Тема сметы:</Text>
        </View>

        <View className="flex-row">
          {(['powder_rose', 'minimal', 'craft'] as QuoteThemeId[]).map((tId) => (
            <TouchableOpacity
              key={tId}
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                setActiveThemeId(tId);
              }}
              className={`px-3 py-1.5 rounded-lg ml-1.5 ${
                activeThemeId === tId ? 'bg-amber-500' : 'bg-neutral-700'
              }`}
            >
              <Text className={`text-xs font-bold ${activeThemeId === tId ? 'text-black' : 'text-white'}`}>
                {tId === 'powder_rose' ? 'Rose' : tId === 'minimal' ? 'Minimal' : 'Craft'}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      {/* Scaled Preview Viewport */}
      <ScrollView className="flex-1 p-4" contentContainerStyle={{ alignItems: 'center' }}>
        <View style={{ transform: [{ scale: 0.32 }], transformOrigin: 'top center' }}>
          <ViewShot ref={viewShotRef} options={{ format: 'png', quality: 1.0 }}>
            <PrintableQuoteCard data={quoteData} theme={QUOTE_THEMES[activeThemeId]} />
          </ViewShot>
        </View>
      </ScrollView>

      {/* Action Footer Bar */}
      <View className="p-4 bg-neutral-950 border-t border-neutral-800 flex-row justify-between">
        <TouchableOpacity
          onPress={handleCopyFormattedText}
          className="w-14 h-14 bg-neutral-800 rounded-2xl items-center justify-center border border-neutral-700"
          accessibilityLabel="Копировать текст"
        >
          <Copy size={22} color="#FFFFFF" />
        </TouchableOpacity>

        <TouchableOpacity
          onPress={handleSaveToPhotoAlbum}
          className="w-14 h-14 bg-neutral-800 rounded-2xl items-center justify-center border border-neutral-700 mx-2"
          accessibilityLabel="Сохранить в фотоальбом"
        >
          <Download size={22} color="#FFFFFF" />
        </TouchableOpacity>

        <TouchableOpacity
          onPress={handleShareToMessenger}
          className="flex-1 h-14 bg-amber-500 rounded-2xl items-center justify-center flex-row"
        >
          <Share2 size={20} color="#000000" className="mr-2" />
          <Text className="text-base font-black text-black">Отправить в Max / Чат</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}
```

---

## 3. Step-by-Step Implementation Steps

1. **Step 1: Vector SBP QR Component & NSPK Formatter**
   - Implement `SbpPayloadBuilder` creating standard fast payment links.
   - Embed `react-native-qrcode-svg` with high resolution (300 DPI equivalent) and centered SBP logo.

2. **Step 2: Designer Themes Definition (F-053)**
   - Create `QUOTE_THEMES` providing color specifications for Powder Rose, Minimal, and Craft.

3. **Step 3: High-Resolution ViewShot Offscreen Rendering (F-054)**
   - Build `PrintableQuoteCard` fixed at $1080 \times 1350$ px.
   - Wrap with `react-native-view-shot` capturing rasterized PNG in $< 280$ ms.

4. **Step 4: System Sharing & Photo Album Save (F-056)**
   - Connect `expo-sharing` targeting Max messenger.
   - Integrate `expo-media-library` checking permissions and creating album «BakeCost».

5. **Step 5: Structured Text Clipboard Snippet (F-055)**
   - Implement `Clipboard.setStringAsync` formatting complete payment instructions with emojis.

6. **Step 6: Branding & Watermark Guard (F-057)**
   - Inject promotional watermark badge on Free tier vs custom bakery logo on PRO tier.

---

## 4. Edge Cases & Error Handling

1. **Media Library Permission Denial:**
   - *Condition:* User rejects photo access permission.
   - *Handling:* UI displays explanatory dialog informing that saving to album is disabled, while leaving messenger share functional.
2. **Missing Customer Phone Number in Profile:**
   - *Condition:* Pastry chef has not filled out SBP profile settings.
   - *Handling:* Screen 5.2 displays a warning banner redirecting to Screen 7.1 to enter phone and bank details before rendering QR.
3. **Low-End Android Device Out-of-Memory on ViewShot:**
   - *Condition:* Budget device crashes capturing 4K texture.
   - *Handling:* ViewShot configuration scales down raster density gracefully to $720 \times 900$ px if available RAM is $< 2$ GB.

---

## 5. Acceptance Criteria (AC)

- **AC-1:** Graphic estimate card renders and captures to PNG in under 280 ms.
- **AC-2:** Generated SBP QR code scans effortlessly inside Russian mobile banking apps from mobile screens and printed sheets.
- **AC-3:** User can toggle between Powder Rose, Minimal, and Craft themes with instantaneous UI preview.
- **AC-4:** Saving to photos stores the card into an album titled «BakeCost» in device storage.
- **AC-5:** Copying to clipboard produces structured text with SBP phone, bank, deposit sum, and instructions.
- **AC-6:** Free tier includes BakeCost watermark; PRO tier displays custom bakery branding.

---

## 6. Definition of Done (DoD)

- [ ] SBP QR scannability verified with T-Bank and Sberbank mobile applications.
- [ ] ViewShot capture tested on Android 14 and iOS 18 devices.
- [ ] Photo album export verified in native iOS Photos and Google Photos.
- [ ] Design themes conform to bakery aesthetic standards.
- [ ] Code fully compliant with `Develop/Stack.md`.
