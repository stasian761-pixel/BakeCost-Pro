# Task 12: Implementation of Dynamic SBP Payment QR Code for Order Deposit (VF-010)

> **Статус:** 📋 Готово к реализации  
> **Дата:** Октябрь 2026  
> **Раздел:** Develop / Tasks  
> **Связанная фича:** [VF-010: Dynamic SBP QR Deposit](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/Features/VF-010-dynamic-sbp-qr-deposit.md)  
> **Целевые экраны:**  
> * [Screen 5.2: Генератор сметы Max (PNG)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/Screens/quote-preview-screen.md)  
> * [Screen 3: Калькулятор десерта («Единый чек»)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/Screens/dessert-calculator-screen.md)  
> * [Screen 4: Календарь заказов и дедлайнов](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/Screens/orders-calendar-screen.md)  
> **Связанные таблицы БД:**  
> * [`bakery_settings`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/Develop/Data%20Base/01-bakery-settings.md)  
> * [`orders`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/Develop/Data%20Base/07-orders.md)  
> * 📄 [Технический стек: Develop/Stack.md](file:///F:/Идеи%20и%20MVP/V1%20MVP/Develop/Stack.md)  
> **Назначение:** Генерация динамического векторного платежного QR-кода СБП на точную сумму 50% задатка без ручного ввода номера карты клиентом, с привязкой телефона и банка мастера из профиля настроек кондитерской.

---

## 1. Цель задачи и бизнес-ценность

До 35% потенциальных клиентов отваливаются на этапе внесения задатка, когда кондитер пишет в мессенджере длинные реквизиты: *«Переведите 1 500 ₽ на Сбер по номеру 8-916-...»*. Клиент забывает, путает банки, боится ошибиться в цифрах или ленится копировать номер карты. Кондитер либо закупает клубнику и сыр на свои деньги с риском невыкупа торта (чистый убыток 2 000–3 500 ₽), либо откладывает закупку и срывает дедлайн.

**Идеальный конечный результат (ИКР):**
В карточке сметы Max ([VF-009](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/Features/VF-009-offline-max-png-quote-generator.md)) генерируется векторный QR-код с предзаполненной суммой задатка (ровно 50%). Заказчик наводит камеру смартфона прямо в чате WhatsApp/Telegram — мгновенно открывается мобильный банк (Сбер, Т-Банк, Альфа, ВТБ) с подставленной суммой и назначением платежа. Оплата проходит в 1 тап за 30 секунд.

---

## 2. Архитектурное решение

### 2.1. Генератор платежных строк СБП и ГОСТ (TypeScript)

Поддерживается гибридный режим формирования строки полезной нагрузки:
1. **Режим 1 (По умолчанию):** Нативный диплинк СБП НСПК по номеру телефона (для самозанятых и физлиц).
2. **Режим 2 (ГОСТ Р 56042-2014 `ST00012`):** Для кондитеров-ИП с расчетным счетом.

```typescript
// src/core/services/sbp-qr-generator.ts

export interface SbpPhoneQrParams {
  phone: string;
  depositAmountRub: number;
  orderNumber: string;
}

export interface GostQrParams {
  recipientName: string;
  bankAccount: string;
  bic: string;
  bankName: string;
  depositAmountRub: number;
  orderNumber: string;
}

/** Очистка строк от спецсимволов и пайпов '|' для предотвращения сбоев парсинга */
export function sanitizeQrString(input: string): string {
  return input.replace(/[|\r\n\t]/g, ' ').trim();
}

/** Нормализация телефонного номера к формату +79XXXXXXXXX */
export function normalizeRussianPhone(phone: string): string {
  const digits = phone.replace(/\D/g, '');
  if (digits.length === 11 && (digits.startsWith('7') || digits.startsWith('8'))) {
    return `+7${digits.slice(1)}`;
  }
  if (digits.length === 10) {
    return `+7${digits}`;
  }
  return `+${digits}`;
}

/**
 * Режим 1: Генерация нативной платежной строки СБП по номеру телефона
 * При наведении камеры смартфона ОС предлагает открыть банковское приложение
 */
export function generateNativeSbpQrPayload(params: SbpPhoneQrParams): string {
  const phone = normalizeRussianPhone(params.phone);
  const amountStr = params.depositAmountRub.toFixed(2);
  const message = encodeURIComponent(sanitizeQrString(`Задаток заказ #${params.orderNumber}`));
  
  return `sbp://pay?phone=${phone}&amount=${amountStr}&message=${message}`;
}

/**
 * Режим 2: Банковский стандарт ГОСТ Р 56042-2014 (ST00012)
 * Универсальный банковский QR для безналичных переводов на счет мастера
 */
export function generateGostQrPayload(params: GostQrParams): string {
  const sumKopecks = Math.round(params.depositAmountRub * 100);
  const purpose = sanitizeQrString(`Задаток заказ #${params.orderNumber}`);

  return [
    'ST00012',
    `Name=${sanitizeQrString(params.recipientName)}`,
    `PersonalAcc=${sanitizeQrString(params.bankAccount)}`,
    `BankName=${sanitizeQrString(params.bankName)}`,
    `BIC=${sanitizeQrString(params.bic)}`,
    `Sum=${sumKopecks}`,
    `Purpose=${purpose}`,
  ].join('|');
}
```

### 2.2. Сервис интеграции с настройками кондитерской

```typescript
// src/core/services/payment-settings-service.ts
import { ExpoSQLiteDatabase } from 'drizzle-orm/expo-sqlite';
import { eq } from 'drizzle-orm';
import { bakerySettings } from '@/core/database/schema';
import { generateNativeSbpQrPayload, generateGostQrPayload } from './sbp-qr-generator';

export interface PaymentQrOptions {
  totalOrderPriceRub: number;
  orderNumber: string;
}

export async function getOrderDepositQrPayload(
  db: ExpoSQLiteDatabase,
  options: PaymentQrOptions
): Promise<{ qrString: string; depositRub: number; mode: 'sbp_phone' | 'gost' }> {
  // 1. Извлечение настроек кондитерской (синглтон 'default')
  const [settings] = await db
    .select()
    .from(bakerySettings)
    .where(eq(bakerySettings.id, 'default'))
    .limit(1);

  // 2. Расчет 50% задатка с округлением до целых рублей в пользу точности
  const depositRub = Math.round(options.totalOrderPriceRub * 0.5);

  // 3. Если заполнены полные банковские реквизиты (счет 20 знаков и БИК 9 знаков) — используем ГОСТ
  if (
    settings?.bankAccount &&
    settings.bankAccount.length === 20 &&
    settings?.bankBic &&
    settings.bankBic.length === 9 &&
    settings?.sbpRecipientName
  ) {
    const qrString = generateGostQrPayload({
      recipientName: settings.sbpRecipientName,
      bankAccount: settings.bankAccount,
      bic: settings.bankBic,
      bankName: settings.sbpBankName || 'Банк получателя',
      depositAmountRub: depositRub,
      orderNumber: options.orderNumber,
    });
    return { qrString, depositRub, mode: 'gost' };
  }

  // 4. По умолчанию используем телефон СБП
  const phone = settings?.sbpPhone || '+79990000000';
  const qrString = generateNativeSbpQrPayload({
    phone,
    depositAmountRub: depositRub,
    orderNumber: options.orderNumber,
  });

  return { qrString, depositRub, mode: 'sbp_phone' };
}
```

---

## 3. Пошаговый план реализации

### Шаг 1: Сервисный модуль СБП
- Создать файл `src/core/services/sbp-qr-generator.ts`.
- Реализовать функции нормализации телефонов, санитайзинга строк и сборки полезной нагрузки (SBP и ГОСТ).
- Написать unit-тесты:
  - Проверка расчета 50% задатка для торта 3 850 ₽ ➔ ровно 1 925.00 ₽;
  - Проверка очистки пайпов `|` и спецсимволов;
  - Проверка генерации ГОСТ строки в копейках (`Sum=192500`).

### Шаг 2: Сервис чтения профиля кондитерской
- Создать `src/core/services/payment-settings-service.ts`.
- Реализовать автоматическое извлечение платежных реквизитов мастера из таблицы `bakery_settings`.

### Шаг 3: Векторная отрисовка в компоненте сметы
- В `src/components/quote/QuoteCardView.tsx`:
  - Использовать `react-native-qrcode-svg` с размером 180×180 px;
  - Установить `quietZone={8}` (белая рамка вокруг QR-кода);
  - Добавить подпись: `Оплата задатка 50% по СБП`.
  - При отсутствии настроенного телефона в профиле выводить предупреждающую плашку в режиме предпросмотра: *«Укажите ваш номер телефона в настройках, чтобы клиенты могли переводить задаток»*.

### Шаг 4: Текстовый дубликат для мессенджеров и email
- В сервисе `quote-renderer.ts` при экспорте через нативный Share Sheet формировать текстовый блок под картинкой сметы (для отправки в любые мессенджеры и email):
  ```text
  💳 Для подтверждения заказа переведите задаток 1 925 ₽ по СБП:
  • Телефон: +7 (913) XXX-XX-XX
  • Банк: Т-Банк
  • Получатель: Анна С.
  ```

---

## 4. Граничные случаи (Edge Cases)

1. **Нечетная сумма заказа (3 855 ₽):** 50% составляет 1 927.50 ₽. Калькулятор округляет задаток математически: ровно 1 928 ₽, исключая копеечные споры.
2. **Не заполнен номер телефона в настройках:** Система генерирует QR с плейсхолдером и подсвечивает поле в профиле красным индикатором, предотвращая отправку некорректного QR клиенту.
3. **Отсутствие интернета у заказчика при сканировании:** Векторный QR считывается нативно и запускает банковское приложение офлайн (банк сам подключится к сети при подтверждении перевода).

---

## 5. Критерии приемки (Acceptance Criteria)

- **AC-1:** Сканирование QR-кода камерой через «Сбербанк Онлайн» и «Т-Банк» открывает экран перевода с суммой задатка и назначением платежа.
- **AC-2:** Сумма задатка в QR-коде строго равна 50% от согласованной стоимости торта.
- **AC-3:** Генерация векторного QR-кода выполняется офлайн за время $<15$ мс.
- **AC-4:** Реквизиты мастера (телефон, банк, имя) автоматически подтягиваются из таблицы `bakery_settings` без повторного ввода.
- **AC-5:** Карточка сметы со встроенным динамическим QR СБП передается в нативный системный диалог смартфона для мгновенной отправки клиенту через любой установленный мессенджер или email в 1 тап.

---

## 6. Definition of Done (DoD)

- [ ] Модули `sbp-qr-generator.ts` и `payment-settings-service.ts` написаны на TypeScript и строго типизированы.
- [ ] Протестировано сканирование QR-кода на тестовых устройствах iOS и Android через банковские приложения РФ.
- [ ] Очистка спецсимволов защищает строку от синтаксических ошибок в банковских парсерах.
- [ ] Соответствует манифесту 100% Offline-First (работает без бэкенда).
