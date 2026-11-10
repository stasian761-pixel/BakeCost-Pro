---
name: v1-design-system
description: >-
  Use this skill whenever creating, updating, styling, or reviewing UI components, screens, layouts, or modals
  within the V1 MVP core of BakeCost Pro in 'F:\Идеи и MVP\V1 MVP'. Make sure to use this skill whenever the user mentions
  V1 MVP screens, components, Tailwind, NativeWind, buttons, sliders, cards, color tokens, or kitchen ergonomics,
  even if they do not explicitly say 'design system'. Enforces the 'Frosted Kitchen Ledger' (Serene UI) aesthetic,
  OKLCH tokens, 5 bottom tabs (Home, Desserts, Pantry, Orders, Settings), 3 utility modals, 12 core features (VF-01 to VF-12), and strict touch targets >= 48-56dp.
  Can be invoked directly via /v1-design.
---

# Навык: Использование Дизайн-системы V1 MVP («Frosted Kitchen Ledger»)

> **Расположение мастер-спецификации:** [`F:\Идеи и MVP\V1 MVP\Design\Readme.md`](file:///F:/Идеи%20и%20MVP/V1%20MVP/Design/Readme.md)  
> **Сфера применения:** Проектирование, кодогенерация и рефакторинг UI-компонентов ядра V1 MVP в каталоге `F:\Идеи и MVP\V1 MVP`.  
> **Команда вызова:** `/v1-design`

---

## 1. Фундаментальные принципы UI в ядре V1 MVP

Каждый UI-компонент, создаваемый или редактируемый в V1 MVP, подчиняется жестким правилам:

1. **Периметр ядра (Strict Perimeter):**
   - **5 вкладок** нижнего бара (`app/(tabs)/`: `index.tsx`, `desserts.tsx`, `pantry.tsx`, `orders.tsx`, `settings.tsx`) и утилитарные модальные окна (`app/(modals)/`: `pan-scaler.tsx`, `quote-preview.tsx`, `paywall.tsx`, калькулятор).
   - Никаких скрытых многоуровневых меню, регистрации (Zero-Auth) и удаленных сетевых запросов (100% Offline-First).
2. **Палитра «Амбарной книги кондитера» (Frosted Kitchen Ledger):**
   - Базовый фон: теплый крем `--background` (`#FAF7F2` / `bg-background`).
   - Основной текст: темный какао `--foreground` (`#34302B` / `text-foreground`).
   - **Категорически запрещен чистый черный цвет (`#000000`, `text-black`)**.
   - Акцент и CTA: теплая терракота `--primary` (`#C4552D` / `bg-primary`).
   - Чистая прибыль и маржа: шалфейный зеленый `--success` (`#4E8657` / `text-success`).
   - Алерты инфляции и бейджи: теплый песок `--secondary` (`#E8CBB5` / `bg-secondary`).
3. **Шрифтовая иерархия:**
   - **Sora (`font-display`):** Все числовые значения выручки, себестоимости, цен в рублях, таймеры дедлайнов и заголовки.
   - **Manrope (`font-sans`):** Все названия ингредиентов, пояснения, подписи полей и единицы измерения (`г`, `₽`, `см`).
4. **Стандарт кухонной эргономики (Kitchen First):**
   - Кондитер работает на кухне в муке, влажными руками или в нитриловых перчатках.
   - **Абсолютный минимум зоны нажатия:** **$\ge 48 \times 48$ dp** для любых кнопок, степперов `[ - ]` / `[ + ]`, чекбоксов и строк списков.
   - **Высота главных кнопок действий (CTA):** **$56$ dp** (`h-14 min-h-[56px]`).
   - **Безопасные отступы:** gap $\ge 8–12$ px между соседними кликабельными зонами.
5. **Тактильная отдача и подсветка экрана:**
   - Каждое нажатие сопровождается пружинным эффектом `active:scale-[0.98]` и легким виброоткликом `expo-haptics`.
   - В калькуляторе десертов и таймерах сборки активируется `expo-keep-awake`.

---

## 2. Пошаговая последовательность для ИИ-агента при создании / правке UI

При выполнении любой задачи на создание или модификацию интерфейса в V1 MVP следуйте строгому 5-этапному пайплайну:

```mermaid
flowchart TD
    P1["Этап 1: Трассировка задачи<br/>(Определение фичи VF-01..VF-12 и одного из 7 экранов)"]
    P2["Этап 2: Выбор компонентов UI Kit<br/>(Glass, V1AppHeader, Field, MiniMetric, Quick)"]
    P3["Этап 3: Кодогенерация на NativeWind v4<br/>(Токены, Sora, Manrope, h-14 для CTA)"]
    P4["Этап 4: Интеграция нативных возможностей<br/>(Expo Haptics, Keep-Awake, react-native-qrcode-svg)"]
    P5["Этап 5: Проверка по чеклисту приемки"]

    P1 --> P2 --> P3 --> P4 --> P5
```

### Этап 1. Трассировка задачи
Перед написанием кода определите, к какому из 7 экранов относится компонент:
- **Экран 1 (Дашборд):** [`daily-operations-dashboard-design.md`](file:///F:/Идеи%20и%20MVP/V1%20MVP/Design/daily-operations-dashboard-design.md) (Фичи: VF-01, VF-11, VF-12)
- **Экран 2 (Кладовая):** [`pantry-catalog-design.md`](file:///F:/Идеи%20и%20MVP/V1%20MVP/Design/pantry-catalog-design.md) (Фичи: VF-02, VF-03)
- **Экран 3 (Калькулятор):** [`dessert-calculator-design.md`](file:///F:/Идеи%20и%20MVP/V1%20MVP/Design/dessert-calculator-design.md) (Фичи: VF-04, VF-05, VF-06, VF-07, VF-12)
- **Экран 4 (Календарь):** [`orders-calendar-design.md`](file:///F:/Идеи%20и%20MVP/V1%20MVP/Design/orders-calendar-design.md) (Фичи: VF-10, VF-11)
- **Модалка 5.1 (Pan Scaler):** [`pan-scaler-design.md`](file:///F:/Идеи%20и%20MVP/V1%20MVP/Design/pan-scaler-design.md) (Фича: VF-08)
- **Модалка 5.2 (Смета Max):** [`quote-preview-design.md`](file:///F:/Идеи%20и%20MVP/V1%20MVP/Design/quote-preview-design.md) (Фичи: VF-07, VF-09, VF-10)
- **Модалка 5.3 (Пейволл):** [`paywall-design.md`](file:///F:/Идеи%20и%20MVP/V1%20MVP/Design/paywall-design.md) (Лимиты Free-тарифа)

### Этап 2. Сборка из готовых примитивов дизайн-системы
Используйте утвержденные сниппеты компонентов из [`F:\Идеи и MVP\V1 MVP\Design\Readme.md`](file:///F:/Идеи%20и%20MVP/V1%20MVP/Design/Readme.md):
- Для карточек данных используйте `Glass` (`rounded-lg border border-border bg-surface/75 p-4 shadow-soft`).
- Для полей ввода используйте `Field` с правым суффиксом (`₽`, `г`, `см`).
- Для основных действий используйте полноразмерные кнопки `h-14 min-h-[56px] bg-primary rounded-md`.

### Этап 3. Стилизация NativeWind v4 (React Native)
Никаких веб-стилей, CSS Grid или директив `@apply`! Только семантические классы на мобильных примитивах:
```tsx
import { View, Text, Pressable } from "react-native";
import * as Haptics from "expo-haptics";

export function DessertCard({ title, price, netProfit, onPress }: DessertCardProps) {
  const handlePress = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    onPress();
  };

  return (
    <Pressable
      onPress={handlePress}
      className="rounded-lg border border-border bg-surface/75 p-4 shadow-soft active:scale-[0.98] transition-all"
    >
      <Text className="font-display text-base font-semibold text-foreground">
        {title}
      </Text>
      <View className="flex-row items-center justify-between mt-2">
        <Text className="font-display text-lg font-bold text-foreground">
          {price} ₽
        </Text>
        <Text className="font-sans text-xs font-bold text-success bg-success/15 px-2 py-0.5 rounded-sm">
          +{netProfit} ₽ в карман
        </Text>
      </View>
    </Pressable>
  );
}
```

### Этап 4. Включение защиты от инфляции и каскадного пересчета
- При изменении цены в Кладовой отображать бейдж инфляции `🔴 (+18% за мес)`.
- Кнопка каскадного пересчета обязана срабатывать в 1 тап и завершать обновление базы SQLite за $<35$ мс.

---

## 3. Точные правила типографики и токенов для V1 MVP

| Элемент интерфейса | Шрифт | Класс размера и веса | Семантический цвет |
| :--- | :--- | :--- | :--- |
| Выручка и чистая прибыль на дашборде | **Sora** | `font-display text-[36px] font-semibold leading-none` | `text-foreground` (`#34302B`) |
| Заголовок экрана / модалки | **Sora** | `font-display text-2xl font-semibold` | `text-foreground` |
| Название десерта в карточке | **Sora** | `font-display text-base font-semibold` | `text-foreground` |
| Итоговая цена десерта | **Sora** | `font-display text-xl font-bold` | `text-foreground` |
| Сумма чистой прибыли «в карман» | **Sora** | `font-display text-lg font-bold` | `text-success` (`#4E8657`) |
| Название сырья в строке Кладовой | **Manrope** | `font-sans text-sm font-semibold` | `text-foreground` |
| Удельная цена (`1.31 ₽/г`) | **Manrope** | `font-sans text-xs font-medium` | `text-muted-foreground` (`#7F776E`) |
| Бейдж «В сборке» / «Задаток» | **Manrope** | `font-sans text-[10px] font-bold tracking-wide` | Зависит от статуса |
| Главная кнопка CTA (высота 56dp) | **Sora** | `font-display text-sm font-bold tracking-wide` | `text-primary-foreground` |

---

## 4. Антипаттерны: чего делать КАТЕГОРИЧЕСКИ НЕЛЬЗЯ

1. ❌ **Никакого черного цвета (`#000000`):** Запрещено писать `text-black`, `bg-black`, `border-black`. Использовать только `text-foreground` (`#34302B`) или `border-border`.
2. ❌ **Никаких мелких кнопок:** Запрещены кнопки и иконки с областью нажатия $<48$ dp. Всегда указывать `min-h-[48px]` (для второстепенных) и `min-h-[56px]` (для главных CTA).
3. ❌ **Никаких веб-псевдоклассов `hover:`:** В мобильном приложении используется исключительно `active:scale-[0.98]`.
4. ❌ **Никаких внешних REST API и Zero-Auth экранов:** В V1 MVP нет экранов логина, регистрации, ввода SMS или паролей.
5. ❌ **Никакой конкатенации валюты вручную:** Цены форматируются строго через хелпер `formatRub()` с неразрывным пробелом (`3 600\u00A0₽`).

---

## 5. Чеклист самоконтроля для AI-агента

Перед сдачей любого UI-компонента или экрана ядра V1 MVP выполните проверку:
- [ ] Экран или компонент строго соответствует одной из 12 фичей ядра (VF-01 — VF-12)?
- [ ] Фон экрана установлен в `bg-background` (`#FAF7F2`), а текст — в `text-foreground` (`#34302B`)?
- [ ] Цифры, цены и заголовки оформлены шрифтом **Sora** (`font-display`)?
- [ ] Описания, подписи полей и строки ингредиентов оформлены шрифтом **Manrope** (`font-sans`)?
- [ ] Все интерактивные элементы имеют зону нажатия $\ge 48$ dp (главный CTA — **56 dp**)?
- [ ] Добавлен тактильный отклик `Haptics.impactAsync` и класс `active:scale-[0.98]`?
- [ ] Для экранов с расчетами (калькулятор, сборка) подключен `KeepAwake`?
- [ ] Отсутствуют выдуманные цвета, шрифты или не утвержденные библиотеки?
