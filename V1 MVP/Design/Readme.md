# Дизайн-система "Frosted Kitchen Ledger" (Serene UI) — BakeCost Pro V1 MVP

> **Статус:** ✅ Утвержденная мастер-спецификация дизайн-системы V1 MVP  
> **Дата:** Октябрь 2026  
> **Раздел:** Design (V1 MVP)  
> **Целевые платформы:** iOS (App Store), Android (RuStore / Google Play)  
> **Технологический стек:** React Native (Expo SDK 52+, New Architecture), NativeWind v4 (Tailwind CSS), Lucide Icons, Expo Haptics, Expo Keep-Awake, react-native-qrcode-svg, react-native-view-shot  
> **Назначение:** Полная спецификация визуального стиля, дизайн-токенов, эргономики Kitchen First (зоны нажатия $\ge 48–56$ dp), библиотеки UI-компонентов и реестра дизайн-спецификаций всех экранов ядра V1 MVP (5 основных вкладок Serene UI + модальные окна расчетов, сметы и настроек).

---

## 1. Философия и визуальная концепция: "Frosted Kitchen Ledger"

Интерфейс **BakeCost Pro (V1 MVP)** спроектирован специально для реальных кухонных условий: работа влажными руками или в перчатках, мука на столе, яркий свет вытяжки или приглушенное освещение вечерней смены у духовки.

Концепция **"Frosted Kitchen Ledger" (Serene UI)** объединяет:
1. **Эстетика амбарной книги кондитера (Artisan Ledger):** Теплые природные оттенки выпечки — пергамент, бисквит, карамель, шалфей. Полный отказ от холодного офисного хайтека и чистого черного цвета `#000000` в пользу тактильной ремесленной мастерской.
2. **Полупрозрачный глассморфизм (Frosted Glassmorphism):** Легкие матовые карточки (`bg-surface/75` с `backdrop-blur-xl`), парящие над мягкими фоновыми световыми сферами (Ambient Orbs). Это создает физическую глубину слоев без визуального мусора.
3. **Строгая функциональность без декоративного шума:** Цвет несет исключительно смысловую нагрузку:
   - **Теплая терракота / Карамель (`--primary`):** Главный фокус внимания, ключевой CTA ($\ge 56$ dp), алерт скачка цен, срочный дедлайн заказа «Сегодня».
   - **Шалфейный зеленый (`--success`):** Чистая прибыль «в карман», маржинальность десерта, статус «Готов / Оплачен».
   - **Теплый песок / Абрикос (`--secondary`):** Мягкие акцентные бейджи, информационные плашки инфляции.
   - **Темный эспрессо (`--foreground`):** Контрастный, комфортный для глаз текст вместо агрессивного черного.
4. **Дисциплинированная геометрия:** Внешние карточки имеют строгий радиус **8 px** (`rounded-lg`), внутренние элементы, инпуты и кнопки — **6 px** (`rounded-md`). Отказ от гипертрофированных «мыльных пузырей» обеспечивает плотность кухонных данных и профессиональный вид.
5. **Фокус V1 MVP:** В ядре V1 MVP полностью исключены лишние перегруженные подменю и внешние зависимости. Интерфейс сфокусирован на **5 ключевых вкладках** нижнего бара («Главная», «Десерты», «Кладовая», «Заказы», «Настройки») и утилитарных модальных окнах (калькулятор, скейлер форм, смета, пейволл).

---

## 2. Палитра дизайн-токенов (Color Tokens)

Система построена на цветовом пространстве **OKLCH**, гарантирующем равномерную воспринимаемую яркость и идеальный контраст на любых экранах (от OLED флагманов до бюджетных планшетов).

### 2.1. Светлая тема (Дневной режим кухни)

| Токен | Значение OKLCH | HEX Approx | Роль и назначение в интерфейсе |
| :--- | :--- | :--- | :--- |
| `--background` | `oklch(0.976 0.012 72)` | `#FAF7F2` | **Теплый крем / Светлое тесто** — базовый фон экранов |
| `--foreground` | `oklch(0.29 0.025 55)` | `#34302B` | **Темный какао / Эспрессо** — основной текст, заголовки, цифры |
| `--surface` | `oklch(1 0 0 / 72%)` | `rgba(255,255,255,0.72)` | **Матовое стекло** — поверхность карточек с размытием |
| `--primary` | `oklch(0.59 0.14 35)` | `#C4552D` | **Теплая терракота / Карамель** — главный CTA, кнопка сметы, алерт цен |
| `--primary-foreground` | `oklch(0.99 0.006 72)` | `#FCFBF9` | **Мягкий белый** — контрастный текст на кнопках CTA |
| `--secondary` | `oklch(0.82 0.075 50 / 55%)`| `#E8CBB5` | **Теплый песок / Абрикос** — фон плашек инфляции, чипсы фильтров |
| `--secondary-foreground`| `oklch(0.40 0.08 35)` | `#6E331A` | **Глубокая терракота** — контрастный текст на песочных плашках |
| `--success` | `oklch(0.54 0.10 135)` | `#4E8657` | **Шалфейный зеленый** — чистый доход, маржа, внесенный задаток |
| `--success-foreground` | `oklch(0.99 0.006 72)` | `#FCFBF9` | **Мягкий белый** — текст на зеленых элементах |
| `--accent` | `oklch(0.85 0.07 135 / 34%)`| `rgba(202,230,207,0.34)` | **Мятный оттенок** — мягкая фоновая подсветка, бейджи выгоды |
| `--accent-foreground` | `oklch(0.42 0.08 135)` | `#2E5E37` | **Глубокий шалфей** — текст на мятных плашках |
| `--destructive` | `oklch(0.59 0.17 27)` | `#CF382B` | **Ягодный красный / Кармин** — удаление строки, критический рост цены |
| `--muted` | `oklch(0.94 0.018 75)` | `#EEEAE3` | **Овсяное молоко** — треки табов, нейтральные разделители |
| `--muted-foreground` | `oklch(0.53 0.025 60)` | `#7F776E` | **Теплый сланец** — подписи полей, единицы измерения (`г`, `₽`) |
| `--border` | `oklch(0.40 0.02 55 / 12%)` | `rgba(88,80,72,0.12)` | **Тонкая граница** — контур стеклянных карточек |
| `--input` | `oklch(0.40 0.02 55 / 14%)` | `rgba(88,80,72,0.14)` | **Контур инпута** — границы полей ввода при фокусе |

### 2.2. Фоновые эмиттеры света (Ambient Glow Orbs)
Для создания благородной глубины под матовыми карточками на экранах размещаются 3 размытые сферы:
- Сфера 1 (Вверху слева): `size-72 rounded-full bg-secondary/50 blur-3xl -top-24 -left-24`
- Сфера 2 (Справа по центру): `size-80 rounded-full bg-accent/55 blur-3xl top-52 -right-28`
- Сфера 3 (Внизу слева): `size-64 rounded-full bg-primary/10 blur-3xl bottom-20 left-20`

---

## 3. Типографика и шрифтовая иерархия

Дизайн-система использует шрифтовую пару: **Sora** для выразительных цифр, сумм и заголовков + **Manrope** для интерфейсных текстов и таблиц.

```
                  ┌──────────────────────────────────────────────┐
                  │          Sora (Display / Numbers)            │
                  │   Крупные суммы выручки, цены, дедлайны      │
                  └──────────────────────┬───────────────────────┘
                                         │
                  ┌──────────────────────┴───────────────────────┐
                  │           Manrope (Sans / Body)              │
                  │   Поля ввода, строки сырья, бейджи, подсказки│
                  └──────────────────────────────────────────────┘
```

### 3.1. Шрифтовые стили и классы NativeWind

| Роль | Шрифт | Размер / Интерлиньяж | Вес | Класс NativeWind | Пример использования |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Hero Metric** | Sora | 36–38px / 1.0 | 600 SemiBold | `font-display text-[36px] font-semibold leading-none` | «24 600 ₽» (Чистая прибыль недели) |
| **Display 1** | Sora | 26–28px / 1.15 | 600 SemiBold | `font-display text-[26px] font-semibold leading-tight` | «Привет, Анна! 👋» |
| **Display 2** | Sora | 22–24px / 1.2 | 600 SemiBold | `font-display text-2xl font-semibold` | Заголовки экранов и модалок |
| **Display 3** | Sora | 18–20px / 1.25 | 600 SemiBold | `font-display text-xl font-semibold` | Итог сметы, таймер дедлайна |
| **Card Heading**| Sora | 15–16px / 1.3 | 600 SemiBold | `font-display text-base font-semibold` | Названия тортов: «Сникерс 18 см» |
| **Section Title**| Sora | 13–14px / 1.3 | 600 SemiBold | `font-display text-sm font-semibold` | «1. СОСТАВ И КУЛИНАРНЫЕ ПОТЕРИ» |
| **Body Bold** | Manrope | 14px / 1.4 | 700 Bold | `font-sans text-sm font-bold` | «235.00 ₽» (Цена пачки), граммовки |
| **Body Regular**| Manrope | 14px / 1.4 | 500 Medium | `font-sans text-sm font-medium` | Описания, значения полей |
| **UI Caption** | Manrope | 12px / 1.3 | 500 Medium | `font-sans text-xs text-muted-foreground` | Подписи полей («Удельная цена: 1.31 ₽/г») |
| **Eyebrow / Tag**| Manrope | 11–12px / 1.0 | 700 Bold | `font-sans text-xs font-semibold text-primary` | «24 сен, Вт», «СЕГОДНЯ, 18:00» |
| **Micro Badge** | Manrope | 10–11px / 1.0 | 700 Bold | `font-sans text-[10px] font-bold tracking-wide` | Бейджи статусов: «🟡 В сборке», «⭐ PRO» |

---

## 4. Геометрия, скругления и тени

- **Скругления (Corner Radii):**
  - Базовый радиус `--radius: 0.5rem` (8 px).
  - Карточки `Glass`: `rounded-lg` (8 px).
  - Поля ввода, кнопки, ячейки списков: `rounded-md` (6 px).
  - Микро-бейджи, индикаторы: `rounded-sm` (4 px).
  - Фильтры, чипсы категорий: `rounded-full` (таблетки).
- **Мягкие тени (Diffuse Shadows):**
  - `shadow-soft`: `0 10px 30px rgba(52, 48, 43, 0.08)` — рассеянная теплая тень без резких краев.

---

## 5. Стандарты эргономики Kitchen First (V1 MVP)

1. **Минимальная зона нажатия $\ge 48 \times 48$ dp:**
   - Все интерактивные кнопки, степперы веса `[ - ]` / `[ + ]`, чекбоксы и строки выбора обязаны иметь область клика $\ge 48$ dp.
   - Главные кнопки действий (CTA) имеют высоту **$56$ dp** (`h-14`).
   - Кнопки быстрых действий на дашборде имеют высоту **$56–76$ dp**.
2. **Устойчивость к муке и влажным рукам:**
   - Безопасные отступы между кнопками (gap $\ge 8–12$ px), исключающие случайные ложные нажатия.
   - Степперы изменения времени работы и диаметров форм имеют крупные хитбоксы.
3. **Тактильный отклик (Expo Haptics):**
   - Легкий щелчок (`Haptics.impactAsync(Light)`) при переключении табов, фильтров сырья и слайдера маржи.
   - Средний щелчок (`Haptics.impactAsync(Medium)`) при изменении диаметра в Pan Scaler и чекбокса упаковки.
   - Уведомление об успехе (`Haptics.notificationAsync(Success)`) при сохранении торта, каскадном пересчете и генерации PNG-сметы.
4. **Непрерывная подсветка экрана (Kitchen Guard / Expo Keep-Awake):**
   - Экран не гаснет при открытом калькуляторе десерта и таймерах сборки.

---

## 6. Библиотека многократно используемых компонентов (UI Kit V1 MVP)

### 6.1. `Glass` (Контейнер матового стекла)
Базовый строительный блок интерфейса:
```tsx
import { View, ViewProps } from "react-native";

export function Glass({ children, className = "", ...props }: ViewProps & { className?: string }) {
  return (
    <View
      className={`rounded-lg border border-border bg-surface/75 p-4 shadow-soft backdrop-blur-xl ${className}`}
      {...props}
    >
      {children}
    </View>
  );
}
```

### 6.2. `V1AppHeader` (Шапка экрана ядра V1 MVP)
Шапка экрана с датой/надзаголовком, заголовком в Sora и прямым действием (например, бейдж PRO или кнопка закрытия модалки):
```tsx
import { View, Text, Pressable } from "react-native";

interface V1AppHeaderProps {
  eyebrow?: string;
  title: string;
  rightAction?: React.ReactNode;
  onBack?: () => void;
}

export function V1AppHeader({ eyebrow, title, rightAction, onBack }: V1AppHeaderProps) {
  return (
    <View className="flex-row items-center justify-between px-5 pb-3 pt-6">
      <View className="flex-1 pr-3">
        {eyebrow && <Text className="font-sans text-xs font-semibold text-primary">{eyebrow}</Text>}
        <Text className="font-display text-2xl font-semibold text-foreground" numberOfLines={1}>
          {title}
        </Text>
      </View>
      {rightAction && <View>{rightAction}</View>}
    </View>
  );
}
```

### 6.3. `Field` (Поле ввода с фиксацией единиц измерения)
Инпут с меткой и правым суффиксом (`₽`, `г`, `см`, `%`):
```tsx
import { View, Text, TextInput } from "react-native";

interface FieldProps {
  label: string;
  value: string;
  onChangeText?: (text: string) => void;
  suffix?: string;
  keyboardType?: "default" | "numeric" | "decimal-pad";
}

export function Field({ label, value, onChangeText, suffix, keyboardType = "default" }: FieldProps) {
  return (
    <View className="mb-3">
      <Text className="mb-1.5 font-sans text-xs font-medium text-muted-foreground">{label}</Text>
      <View className="h-12 min-h-[48px] flex-row items-center rounded-md border border-input bg-surface/65 px-3">
        <TextInput
          value={value}
          onChangeText={onChangeText}
          keyboardType={keyboardType}
          className="flex-1 font-sans text-sm font-semibold text-foreground"
        />
        {suffix && <Text className="font-sans text-xs font-semibold text-muted-foreground">{suffix}</Text>}
      </View>
    </View>
  );
}
```

### 6.4. `MiniMetric` (Аналитическая плитка метрики)
Компактная плитка для сетки дашборда и калькулятора:
```tsx
import { View, Text } from "react-native";

export function MiniMetric({ label, value }: { label: string; value: string }) {
  return (
    <View className="rounded-md border border-border bg-surface/50 p-3">
      <Text className="font-sans text-[11px] text-muted-foreground">{label}</Text>
      <Text className="mt-1 font-display text-sm font-semibold text-foreground">{value}</Text>
    </View>
  );
}
```

### 6.5. `V1QuickAction` (Крупная кнопка быстрого действия $\ge 56$ dp)
```tsx
import { Pressable, Text } from "react-native";

export function V1QuickAction({
  icon,
  label,
  onPress,
}: {
  icon: React.ReactNode;
  label: string;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      className="h-14 min-h-[56px] flex-1 flex-row items-center justify-center gap-2 rounded-md border border-border bg-surface/75 px-3 active:scale-[0.98]"
    >
      {icon}
      <Text className="font-display text-xs font-semibold text-foreground">{label}</Text>
    </Pressable>
  );
}
```

### 6.6. `InflationBanner` (Алерт инфляции с каскадным пересчетом VF-03)
```tsx
import { View, Text, Pressable } from "react-native";
import { AlertCircle, Zap } from "lucide-react-native";

export function InflationBanner({
  message,
  onCascadePress,
}: {
  message: string;
  onCascadePress: () => void;
}) {
  return (
    <View className="mt-4 rounded-lg border border-secondary bg-secondary/35 p-4">
      <View className="flex-row items-start gap-3">
        <AlertCircle size={20} color="#C4552D" />
        <View className="flex-1">
          <Text className="font-sans text-xs font-bold text-destructive">{message}</Text>
          <Pressable
            onPress={onCascadePress}
            className="mt-2.5 h-11 min-h-[48px] flex-row items-center justify-center gap-2 rounded-md bg-primary px-4 active:scale-[0.98]"
          >
            <Zap size={16} color="#FCFBF9" />
            <Text className="font-display text-xs font-semibold text-primary-foreground">
              Пересчитать все торты каскадом
            </Text>
          </Pressable>
        </View>
      </View>
    </View>
  );
}
```

### 6.7. `V1BottomNav` (Фиксированная панель 5 вкладок Serene UI)
```tsx
// Вкладки V1 MVP (в полном соответствии с serene-ui-main):
// 1. «Главная» (Home)             -> app/(tabs)/index.tsx
// 2. «Десерты» (CookingPot)       -> app/(tabs)/desserts.tsx
// 3. «Кладовая» (ShoppingBasket)  -> app/(tabs)/pantry.tsx
// 4. «Заказы» (CalendarDays)      -> app/(tabs)/orders.tsx
// 5. «Настройки» (Settings)       -> app/(tabs)/settings.tsx
// Классы контейнера:
// fixed bottom-0 left-0 right-0 h-16 min-h-[56px] border-t border-border bg-background/90 px-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] flex-row items-center justify-around backdrop-blur-xl
```

---

## 7. Реестр всех дизайн-спецификаций экранов и модулей ядра V1 MVP

Каждый экран V1 MVP имеет отдельную детальную дизайн-спецификацию в `F:\Идеи и MVP\V1 MVP\Design/`:

| № | Экран / Модуль | Роут Expo Router | Назначение экрана | Файл дизайн-спецификации |
| :---: | :--- | :--- | :--- | :--- |
| **1** | **Главный дашборд** | `app/(tabs)/index.tsx` | Переключатель периода («Неделя / Месяц / Полгода / Год»), чистая прибыль (Выручка − С/С − Налог), объективная динамика, «Прибыль за месяц», срочные заказы из SQLite с переходом в редактирование, быстрые действия («Заказ», «+ Десерт», «Форма»), алерт инфляции | [daily-operations-dashboard-design.md](file:///F:/Идеи%20и%20MVP/V1%20MVP/Design/daily-operations-dashboard-design.md) |
| **2** | **Каталог десертов и техкарт** | `app/(tabs)/desserts.tsx` | Переключатель `[Десерты \| Заготовки]`, маржа %, поиск, фильтры-чипсы, себестоимость vs цена | [desserts-catalog-design.md](file:///F:/Идеи%20и%20MVP/V1%20MVP/Design/desserts-catalog-design.md) |
| **3** | **Кладовая сырья и цены** | `app/(tabs)/pantry.tsx` | Сырье с осенними ценами, дельта инфляции (+8%, -3%), быстрый ввод чека, каскадный пересчет | [pantry-catalog-design.md](file:///F:/Идеи%20и%20MVP/V1%20MVP/Design/pantry-catalog-design.md) |
| **4** | **Журнал и календарь заказов** | `app/(tabs)/orders.tsx` | Хронология выдачи, сегмент `[Список \| Календарь]`, контроль остатка и задатка, звонок и смета | [orders-calendar-design.md](file:///F:/Идеи%20и%20MVP/V1%20MVP/Design/orders-calendar-design.md) |
| **5** | **Настройки кондитерской** | `app/(tabs)/settings.tsx` | Профиль шефа (Анна Воронцова), PRO-статус, блок «Финансы» (ставка 400 ₽, НПД 4%), «Производство», «Данные» | [bakery-settings-design.md](file:///F:/Идеи%20и%20MVP/V1%20MVP/Design/bakery-settings-design.md) |
| **6** | **Калькулятор десерта** | `app/(tabs)/calculator.tsx` | «Единый кухонный чек», пустая карточка создания (`?mode=new`), упёк (+10%), срезка (+12%), упаковка 280 ₽, маржа 52% | [dessert-calculator-design.md](file:///F:/Идеи%20и%20MVP/V1%20MVP/Design/dessert-calculator-design.md) |
| **7** | **Скейлер Pan Scaler** | `app/pan-scaler.tsx` | Экспресс-пересчет форм выбранного десерта из каталога SQLite ($K=D_2^2/D_1^2$), пересчет цены клиенту и округление яиц | [pan-scaler-design.md](file:///F:/Идеи%20и%20MVP/V1%20MVP/Design/pan-scaler-design.md) |
| **8** | **Генератор сметы Max** | `app/(modals)/quote-preview.tsx`| Смета для клиента в мессенджерах, темы оформления (Минимализм, Пудровый, Крафт), буфер $\pm 150$ г | [quote-preview-design.md](file:///F:/Идеи%20и%20MVP/V1%20MVP/Design/quote-preview-design.md) |
| **9** | **Пейволл PRO** | `app/(modals)/paywall.tsx` | 7 дней бесплатно, тарифы Лайт PRO (290 ₽/мес) и Max PRO (490 ₽/мес), безлимит и OCR чеков | [paywall-design.md](file:///F:/Идеи%20и%20MVP/V1%20MVP/Design/paywall-design.md) |

### 7.1. Внешний веб-контур привлечения (вне 7 мобильных экранов ядра)

> [!IMPORTANT]
> Веб-лендинг `bakecost.ru` не расширяет периметр мобильного приложения (**строго 7 экранов** Kitchen UI и **12 фичей** `VF-01`–`VF-12`), а служит внешней точкой отбора 15 участников в Telegram-бот `@Bake_inform_bot?start=alpha`.

| Поверхность | Маршрут / Источник | Ключевые элементы UX | Детальная спецификация |
|---|---|---|---|
| **W.1** **Лендинг Alpha Club 15** | `bakecost.ru` / [pixel-perfect-screenshot-main](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/Лэндос/pixel-perfect-screenshot-main/src/routes/index.tsx) (fallback: [landing/index.html](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/landing/index.html)) | Serene UI OKLCH, живой счетчик слотов (`GET /api/alpha/slots`), `PhoneDemo` (`+2 140 ₽`), фильтр отсева паразитов, 0% веб-форм | [alpha-landing-design.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/Design/alpha-landing-design.md) |

---

## 8. Правила анимаций и интерактивных состояний

- **Микро-отклик нажатия (Tap Active State):** Каждый интерактивный элемент реагирует мягким пружинным сжатием: `active:scale-[0.98] transition-all duration-75`.
- **Плавное появление экрана (Float In):** Плавное нарастание прозрачности и смещение снизу на 8 dp (`opacity: 0 -> 1`, `translateY: 8 -> 0`).
- **Доступность (Reduced Motion):** При включенном системном параметре уменьшения движения анимации масштабирования отключаются.
