# Task 11: Implementation of Offline Graphic Quote Generator Max (VF-009)

> **Статус:** 📋 Готово к реализации  
> **Дата:** Октябрь 2026  
> **Раздел:** Develop / Tasks  
> **Связанная фича:** [VF-009: Offline Graphic Quote Generator Max (PNG)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/Features/VF-009-offline-max-png-quote-generator.md)  
> **Целевые экраны:**  
> * [Screen 5.2: Генератор сметы Max (PNG)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/Screens/quote-preview-screen.md)  
> * [Screen 3: Калькулятор десерта («Единый чек»)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/Screens/dessert-calculator-screen.md)  
> * [Screen 4: Календарь заказов и дедлайнов](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/Screens/orders-calendar-screen.md)  
> **Связанные таблицы БД:**  
> * [`desserts`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/Develop/Data%20Base/05-desserts.md)  
> * [`orders`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/Develop/Data%20Base/07-orders.md)  
> * [`bakery_settings`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/Develop/Data%20Base/01-bakery-settings.md)  
> * 📄 [Технический стек: Develop/Stack.md](file:///F:/Идеи%20и%20MVP/V1%20MVP/Develop/Stack.md)  
> **Назначение:** Офлайн-генерация эстетичной графической сметы формата 4:5 (1080×1350 px) с фотографией, описанием начинки, допуском веса $\pm 150$ г, памяткой транспортировки, платежным QR СБП и 1-тап экспортом через системный Share Sheet (с автоопределением всех установленных мессенджеров и email) за $<300$ мс.

---

## 1. Цель задачи и бизнес-ценность

По данным кастдевов [market-signals-validation.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/Marketing/Market%20search/market-signals-validation.md), традиционные сметы в виде текстовых сообщений или PDF-файлов вызывают трения:
- PDF воспринимается заказчиками как бюрократия и не открывается в 60% случаев на смартфонах;
- Длинные текстовые простыни с перечислением сырья провоцируют торг за каждый грамм маскарпоне;
- Ручная верстка красивых картинок в Canva отнимает у кондитера от 25 до 45 минут на каждый заказ.

**Идеальный конечный результат (ИКР):**
За 1 клик прямо на телефоне без интернета и серверов формируется премиальная карточка 1080×1350 px (вертикальный формат 4:5 под экраны мессенджеров Max, WhatsApp, Telegram). Карточка содержит фото торта, состав слоев, дату выдачи, юридически выверенный вес с буфером $\pm 150$ г, правила перевозки на полу авто и динамический QR СБП на 50% задатка. Клиент получает карточку в чат и вносит предоплату за 30 секунд.

---

## 2. Архитектурное решение

### 2.1. Пайплайн рендеринга и экспорта (`react-native-view-shot` + `expo-sharing`)

```typescript
// src/core/services/quote-renderer.ts
import { captureRef } from 'react-native-view-shot';
import * as Sharing from 'expo-sharing';
import * as ImageManipulator from 'expo-image-manipulator';
import * as FileSystem from 'expo-file-system';
import { View } from 'react-native';

export interface QuoteExportOptions {
  viewRef: React.RefObject<View>;
  orderNumber: string;
  clientName: string;
}

export interface QuoteExportResult {
  fileUri: string;
  renderTimeMs: number;
}

/** 
 * Экспорт графической сметы в PNG 4:5 с защитой от OOM,
 * очисткой EXIF-метаданных и вызовом системного Share Sheet
 */
export async function exportQuoteImageAndShare(
  options: QuoteExportOptions
): Promise<QuoteExportResult> {
  const startTime = Date.now();
  const { viewRef, orderNumber, clientName } = options;

  if (!viewRef.current) {
    throw new Error('Компонент сметы не примонтирован в DOM');
  }

  let rawUri: string;
  try {
    // 1. Попытка рендера в эталонном разрешении 1080x1350 px
    rawUri = await captureRef(viewRef, {
      format: 'png',
      quality: 1.0,
      result: 'tmpfile',
      width: 1080,
      height: 1350,
    });
  } catch (oomError) {
    // Fallback для бюджетных устройств Android с RAM <= 2 ГБ
    rawUri = await captureRef(viewRef, {
      format: 'png',
      quality: 0.9,
      result: 'tmpfile',
      width: 864,
      height: 1080,
    });
  }

  // 2. Очистка EXIF (геолокация, метаданные устройства) ради приватности кондитера
  const sanitized = await ImageManipulator.manipulateAsync(
    rawUri,
    [],
    { compress: 0.95, format: ImageManipulator.SaveFormat.PNG }
  );

  // 3. Фоновая очистка старых временных файлов смет старше 24 часов
  cleanupOldQuoteCacheFiles().catch(() => {});

  // 4. Вызов нативного системного меню «Поделиться»
  const isAvailable = await Sharing.isAvailableAsync();
  if (isAvailable) {
    await Sharing.shareAsync(sanitized.uri, {
      mimeType: 'image/png',
      dialogTitle: `Смета заказа #${orderNumber} для ${clientName}`,
      UTI: 'public.png',
    });
  }

  const renderTimeMs = Date.now() - startTime;
  return {
    fileUri: sanitized.uri,
    renderTimeMs,
  };
}

/** Очистка кэша смет старше 24 часов */
async function cleanupOldQuoteCacheFiles(): Promise<void> {
  try {
    const cacheDir = FileSystem.cacheDirectory;
    if (!cacheDir) return;

    const files = await FileSystem.readDirectoryAsync(cacheDir);
    const now = Date.now();
    const DAY_MS = 24 * 60 * 60 * 1000;

    for (const filename of files) {
      if (filename.startsWith('ReactNative-snapshot') || filename.startsWith('ImageManipulator')) {
        const filePath = `${cacheDir}${filename}`;
        const fileInfo = await FileSystem.getInfoAsync(filePath);
        if (fileInfo.exists && fileInfo.modificationTime && now - fileInfo.modificationTime * 1000 > DAY_MS) {
          await FileSystem.deleteAsync(filePath, { idempotent: true });
        }
      }
    }
  } catch {
    // Игнорируем фоновые ошибки сборщика мусора
  }
}
```

### 2.2. Анатомия визуального компонента карточки `QuoteCardView`

```typescript
// src/components/quote/QuoteCardView.tsx
import React, { forwardRef } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Image } from 'expo-image';
import QRCode from 'react-native-qrcode-svg';

export interface QuoteCardProps {
  bakeryName: string;
  orderNumber: string;
  clientName: string;
  dessertTitle: string;
  photoUri?: string | null;
  baseWeightKg: number;
  weightBufferG: number;
  diameterCm?: number;
  flavorDescription?: string;
  dueDateFormatted: string;
  totalPriceRub: number;
  depositRub: number;
  sbpQrString: string;
  theme: 'light' | 'dark';
}

export const QuoteCardView = forwardRef<View, QuoteCardProps>((props, ref) => {
  const isDark = props.theme === 'dark';
  const remainingRub = Math.max(0, props.totalPriceRub - props.depositRub);

  return (
    <View
      ref={ref}
      collapsable={false}
      style={[
        styles.container,
        { backgroundColor: isDark ? '#1C1917' : '#FFFFFF' },
      ]}
    >
      {/* Шапка кондитерской */}
      <View style={styles.header}>
        <Text style={[styles.bakeryTitle, { color: isDark ? '#F5F5F4' : '#1C1917' }]}>
          {props.bakeryName.toUpperCase()}
        </Text>
        <Text style={styles.orderSubtitle}>СПЕЦИФИКАЦИЯ ЗАКАЗА #{props.orderNumber}</Text>
      </View>

      {/* Фото десерта */}
      <View style={styles.imageContainer}>
        {props.photoUri ? (
          <Image
            source={{ uri: props.photoUri }}
            style={styles.dessertImage}
            contentFit="cover"
            transition={200}
          />
        ) : (
          <View style={[styles.imagePlaceholder, { backgroundColor: isDark ? '#292524' : '#F5F5F4' }]}>
            <Text style={styles.placeholderText}>🎂 {props.dessertTitle}</Text>
          </View>
        )}
      </View>

      {/* Параметры изделия */}
      <View style={styles.metaRow}>
        <Text style={[styles.metaText, { color: isDark ? '#D6D3D1' : '#44403C' }]}>
          👤 Заказчик: <Text style={styles.boldText}>{props.clientName}</Text>
        </Text>
        <Text style={[styles.metaText, { color: isDark ? '#D6D3D1' : '#44403C' }]}>
          📅 Выдача: <Text style={styles.boldText}>{props.dueDateFormatted}</Text>
        </Text>
      </View>

      <View style={styles.metaRow}>
        <Text style={[styles.metaText, { color: isDark ? '#D6D3D1' : '#44403C' }]}>
          ⚖️ Вес: <Text style={styles.boldText}>{props.baseWeightKg} кг (±{props.weightBufferG} г)</Text>
        </Text>
        {props.diameterCm && (
          <Text style={[styles.metaText, { color: isDark ? '#D6D3D1' : '#44403C' }]}>
            📏 Форма: <Text style={styles.boldText}>Ø {props.diameterCm} см</Text>
          </Text>
        )}
      </View>

      {/* Начинка и состав */}
      {props.flavorDescription && (
        <View style={[styles.flavorBox, { backgroundColor: isDark ? '#292524' : '#FAFAF9' }]}>
          <Text style={styles.flavorHeader}>НАЧИНКА И СОСТАВ:</Text>
          <Text style={[styles.flavorBody, { color: isDark ? '#E7E5E4' : '#292524' }]}>
            {props.flavorDescription}
          </Text>
        </View>
      )}

      {/* Памятка по перевозке */}
      <View style={styles.careBox}>
        <Text style={styles.careText}>
          🚗 Перевозить строго на горизонтальном полу автомобиля (не на сиденье!){'\n'}
          ❄️ Хранить в холодильнике при температуре +2...+5°C
        </Text>
      </View>

      {/* Финансовый блок с QR СБП */}
      <View style={[styles.paymentFooter, { borderTopColor: isDark ? '#44403C' : '#E7E5E4' }]}>
        <View style={styles.qrWrapper}>
          <QRCode
            value={props.sbpQrString}
            size={180}
            color="#000000"
            backgroundColor="#FFFFFF"
            quietZone={8}
          />
          <Text style={styles.qrCaption}>Оплата задатка 50% по СБП</Text>
        </View>

        <View style={styles.priceSummary}>
          <Text style={styles.totalLabel}>ИТОГО К ОПЛАТЕ:</Text>
          <Text style={styles.totalPrice}>{props.totalPriceRub.toLocaleString('ru-RU')} ₽</Text>

          <View style={styles.depositBadge}>
            <Text style={styles.depositLabel}>ЗАДАТОК 50%:</Text>
            <Text style={styles.depositAmount}>{props.depositRub.toLocaleString('ru-RU')} ₽</Text>
          </View>

          <Text style={styles.remainingText}>
            Остаток при получении: {remainingRub.toLocaleString('ru-RU')} ₽
          </Text>
        </View>
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  container: {
    width: 1080,
    height: 1350,
    padding: 48,
    justifyContent: 'space-between',
  },
  header: { alignItems: 'center', marginBottom: 16 },
  bakeryTitle: { fontSize: 36, fontWeight: '800', letterSpacing: 2 },
  orderSubtitle: { fontSize: 18, color: '#A8A29E', marginTop: 4, letterSpacing: 1 },
  imageContainer: { width: '100%', height: 460, borderRadius: 24, overflow: 'hidden' },
  dessertImage: { width: '100%', height: '100%' },
  imagePlaceholder: { width: '100%', height: '100%', alignItems: 'center', justifyContent: 'center' },
  placeholderText: { fontSize: 28, color: '#78716C', fontWeight: '600' },
  metaRow: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 12 },
  metaText: { fontSize: 20 },
  boldText: { fontWeight: '700' },
  flavorBox: { padding: 18, borderRadius: 16, marginTop: 12 },
  flavorHeader: { fontSize: 16, fontWeight: '700', color: '#D97706', marginBottom: 4 },
  flavorBody: { fontSize: 18, lineHeight: 24 },
  careBox: { marginTop: 10, padding: 12, backgroundColor: '#FEF3C7', borderRadius: 12 },
  careText: { fontSize: 15, color: '#92400E', lineHeight: 20 },
  paymentFooter: { flexDirection: 'row', borderTopWidth: 2, paddingTop: 20, alignItems: 'center', justifyContent: 'space-between' },
  qrWrapper: { alignItems: 'center' },
  qrCaption: { fontSize: 14, color: '#78716C', marginTop: 6, fontWeight: '600' },
  priceSummary: { alignItems: 'flex-end', flex: 1, paddingLeft: 24 },
  totalLabel: { fontSize: 16, color: '#78716C', fontWeight: '600' },
  totalPrice: { fontSize: 44, fontWeight: '900', color: '#1C1917' },
  depositBadge: { backgroundColor: '#ECFDF5', paddingHorizontal: 16, paddingVertical: 6, borderRadius: 12, marginVertical: 8, alignItems: 'flex-end' },
  depositLabel: { fontSize: 14, color: '#047857', fontWeight: '700' },
  depositAmount: { fontSize: 28, fontWeight: '900', color: '#047857' },
  remainingText: { fontSize: 16, color: '#78716C', fontWeight: '500' },
});
```

---

## 3. Пошаговый план реализации

### Шаг 1: Установка и конфигурирование зависимостей
- Проверить наличие пакетов в `package.json`: `react-native-view-shot`, `expo-sharing`, `expo-image-manipulator`, `expo-file-system`, `expo-image`, `react-native-qrcode-svg`.

### Шаг 2: Реализация компонента карточки `QuoteCardView`
- Создать `src/components/quote/QuoteCardView.tsx` с фиксированными габаритами $1080 \times 1350$ px.
- Поддержать две темы оформления:
  - *«Светлая классика»* (белый фон для легкого чтения и печати);
  - *«Тёмная студия»* (шоколадно-графитовый фон, подчеркивающий сочные ягоды и бисквиты).

### Шаг 3: Сервисный модуль экспорта и очистки кэша
- Создать `src/core/services/quote-renderer.ts`.
- Реализовать захват `captureRef` с обработкой ошибок OOM и понижением разрешения на слабых смартфонах.
- Интегрировать `expo-image-manipulator` для стриппинга EXIF.
- Реализовать сборщик мусора временных файлов старше 24 часов.

### Шаг 4: Экран предпросмотра сметы (Screen 5.2)
- Создать модальный маршрут `app/(modals)/quote-preview.tsx`.
- Отрисовать масштабируемый превью карточки через CSS `transform: [{ scale: screenWidth / 1080 }]`.
- Разместить свитчер тем: `[ ☀️ Светлая ]  [ 🌙 Темная ]`.
- Добавить главную зеленую кнопку действия с тач-таргетом 56 dp:
  `[ 📤 Отправить смету ]`.
- При тапе: виброотклик `Haptics.impactAsync(Medium)`, мгновенная генерация PNG и вызов нативного системного Share Sheet смартфона (ОС телефона сама отображает все установленные мессенджеры: WhatsApp, Telegram, Max, VK, Viber и email-клиенты: Gmail, Mail.ru, Yandex, Apple Mail).

---

## 4. Граничные случаи (Edge Cases)

1. **Тяжелые фото из галереи (>15 МБ):** Компонент `expo-image` автоматически даунсэмплит изображение под размеры контейнера, предотвращая сбои Out Of Memory.
2. **Отсутствие фото:** Отрисовывается эстетичный брендированный плейсхолдер с названием десерта и иконкой торта без поломки верстки.
3. **Отсутствие мессенджеров (Share API Unavailable):** Если системный шеринг недоступен (редкие планшеты), файл сохраняется в системную папку «Загрузки» с показом информационного тоста.
4. **Длинный текст начинки:** Текстовый блок `flavorDescription` ограничен `numberOfLines={4}` с многоточием, чтобы финансовый блок и QR-код гарантированно оставались в границах 1350 px.

---

## 5. Критерии приемки (Acceptance Criteria)

- **AC-1:** Время с момента нажатия кнопки «Отправить смету» до появления нативного системного Share Sheet с установленными мессенджерами и email составляет $<300$ мс.
- **AC-2:** Итоговое PNG-изображение имеет разрешение ровно $1080 \times 1350$ px с четким текстом и сканируемым QR-кодом.
- **AC-3:** Генерация полностью автономна и работает в авиарежиме без доступа к интернету.
- **AC-4:** На карточке четко отображаются: дата выдачи, вес с допуском $\pm 150$ г, памятка перевозки в авто и блок 50% задатка.

---

## 6. Definition of Done (DoD)

- [ ] Модуль `quote-renderer.ts` и компонент `QuoteCardView.tsx` полностью типизированы на TypeScript.
- [ ] Протестирован экспорт на эмуляторе и реальном Android-устройстве.
- [ ] QR-код успешно распознается камерами банковских приложений («Сбербанк Онлайн», «Т-Банк»).
- [ ] Отсутствуют утечки памяти при многократном (10+ раз) рендере смет.
- [ ] Все временные файлы очищаются по таймеру 24 часа.
