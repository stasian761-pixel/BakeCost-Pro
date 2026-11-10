---
name: ai-docs-design-system
description: >-
  Use this skill whenever creating, modifying, reviewing, or styling any UI component, screen, layout, or modal
  belonging to the full BakeCost Pro project in 'F:\Идеи и MVP\AI Docs'. Make sure to use this skill whenever the user mentions
  UI, design system, styling, Tailwind, NativeWind, colors, fonts, buttons, cards, glassmorphism, or kitchen ergonomics,
  even if they do not explicitly mention 'design system'. Enforces the 'Frosted Kitchen Ledger' (Serene UI) aesthetic,
  OKLCH tokens, touch targets >= 48dp, and architectural alignment with 'F:\Идеи и MVP\AI Docs\Design'.
  Can be invoked directly via /ai-docs-design.
---

# Навык: Использование Дизайн-системы AI Docs («Frosted Kitchen Ledger»)

> **Расположение мастер-спецификации:** [`F:\Идеи и MVP\AI Docs\Design\Readme.md`](file:///F:/Идеи%20и%20MVP/AI%20Docs/Design/Readme.md)  
> **Сфера применения:** Проектирование и кодогенерация интерфейсов всех 21 экранов системы BakeCost Pro в каталоге `F:\Идеи и MVP\AI Docs`.  
> **Команда вызова:** `/ai-docs-design`

---

## 1. Главные правила и ценности дизайн-системы

При создании или редактировании любого UI-компонента или экрана ИИ-агент **обязан строго руководствоваться** спецификацией `AI Docs\Design\Readme.md`:

1. **Эстетика «Амбарной книги кондитера» (Artisan Ledger):**
   - Теплые натуральные тона выпечки, сливочного крема и пергамента.
   - **Категорический запрет чистого черного цвета (`#000000`):** Для текстов и заголовков используется только темный какао / эспрессо `--foreground` (`oklch(0.29 0.025 55)` / `#34302B`).
   - Базовый фон приложения — теплый крем `--background` (`oklch(0.976 0.012 72)` / `#FAF7F2`).
2. **Полупрозрачный глассморфизм (Frosted Glassmorphism):**
   - Все информационные карточки используют примитив `Glass`: `rounded-lg border border-border bg-surface/75 backdrop-blur-xl shadow-soft`.
   - Под карточками на экране располагаются мягкие размытые фоновые сферы (Ambient Glow Orbs: `bg-secondary/55`, `bg-accent/60`).
3. **Строгая геометрия (8 px и 6 px):**
   - Внешние контуры карточек: строго **8 px** (`rounded-lg`).
   - Внутренние элементы, инпуты, кнопки: строго **6 px** (`rounded-md`).
   - Таблетки и чипсы фильтров: `rounded-full`.
4. **Шрифтовая пара (Sora + Manrope):**
   - **Sora (`font-display`):** Все цифры, денежные суммы (`₽`), таймеры дедлайнов и заголовки экранов/секций.
   - **Manrope (`font-sans`):** Все подписи, строки списков, плейсхолдеры и пояснительный текст.
5. **Кухонная эргономика Kitchen First:**
   - **Зоны нажатия $\ge 48 \times 48$ dp:** Кондитер работает влажными руками или в перчатках. Ни одна кнопка или интерактивная строка не может быть меньше 48 dp.
   - **Главные CTA кнопки:** Высота **52–56 dp** (`h-13` или `h-14`).
   - **Безопасные отступы:** gap $\ge 8–12$ px между соседними элементами для исключения ложных нажатий.

---

## 2. Пошаговый регламент для ИИ-агента при создании / редактировании UI

Перед написанием или правкой любого кода компонента ИИ-агент обязан выполнить следующие шаги:

```mermaid
flowchart TD
    STEP1["1. Определение экрана и маршрута<br/>(Сверка с Реестром 21 экрана)"]
    STEP2["2. Чтение дизайн-спецификации экрана<br/>(AI Docs/Design/<screen>-design.md)"]
    STEP3["3. Применение дизайн-токенов<br/>(OKLCH, NativeWind классы, Sora/Manrope)"]
    STEP4["4. Проверка кухонной эргономики<br/>(Touch targets >= 48dp, safe gaps)"]
    STEP5["5. Добавление тактильного отклика<br/>(Expo Haptics + Active Scale 0.98)"]
    STEP6["6. Валидация по чеклисту самоконтроля"]

    STEP1 --> STEP2 --> STEP3 --> STEP4 --> STEP5 --> STEP6
```

### Шаг 1: Проверить реестр экранов
Найти целевой экран в таблице раздела 7 [`AI Docs/Design/Readme.md`](file:///F:/Идеи%20и%20MVP/AI%20Docs/Design/Readme.md) и прочитать файл его спецификации (например, `daily-operations-dashboard-design.md`, `dessert-calculator-design.md` и т.д.).

### Шаг 2: Использовать утвержденные компоненты ядра
Не изобретать кастомную верстку с нуля, а собирать интерфейс из примитивов Serene UI:
- Карточки ➔ `<Glass>`
- Заголовок ➔ `<AppHeader>`
- Поля ввода ➔ `<Field>` с фиксацией суффикса (`₽`, `г`, `см`, `%`)
- Аналитика ➔ `<MiniMetric>`
- Быстрые действия ➔ `<Quick>`
- Переключатели ➔ `<Segment>`
- Нижний бар ➔ `<BottomNav>` (5 вкладок для полной версии)

### Шаг 3: Стилизация только через семантические классы NativeWind v4
Использовать утвержденную палитру:
```tsx
// Карточка десерта
<View className="rounded-lg border border-border bg-surface/75 p-4 shadow-soft backdrop-blur-xl">
  <Text className="font-display text-base font-semibold text-foreground">
    Торт «Малиновый»
  </Text>
  <Text className="font-display text-lg font-bold text-success mt-1">
    3 600 ₽
  </Text>
</View>
```

### Шаг 4: Контроль тактильности и анимаций
- Добавить пружинный микродроп при тапе: `active:scale-[0.98] transition-all`.
- При вызове действий подключать `expo-haptics`:
  ```typescript
  import * as Haptics from "expo-haptics";
  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  ```

---

## 3. Таблица соответствия дизайн-токенов (OKLCH ➔ NativeWind)

| Элемент UI | Семантический цвет | Класс NativeWind | Запрещенный антипаттерн |
| :--- | :--- | :--- | :--- |
| Фон экрана | Теплый крем (`#FAF7F2`) | `bg-background` | ❌ `bg-white`, `bg-gray-100` |
| Основной текст | Темный какао (`#34302B`) | `text-foreground` | ❌ `text-black`, `text-[#000000]` |
| Карточки | Матовое стекло (75%) | `bg-surface/75 border-border` | ❌ Непрозрачный плоский фон |
| Кнопка CTA | Теплая терракота (`#C4552D`) | `bg-primary text-primary-foreground` | ❌ Синие или фиолетовые кнопки |
| Чистая прибыль | Шалфейный зеленый (`#4E8657`) | `text-success` / `bg-success` | ❌ Ядовитый кислотный лайм |
| Второстепенный текст | Теплый сланец (`#7F776E`) | `text-muted-foreground` | ❌ Серый `text-gray-400` |
| Бейджи и алерты | Теплый песок (`#E8CBB5`) | `bg-secondary/40 text-secondary-foreground` | ❌ Дефолтные бутстрап-цвета |

---

## 4. Чеклист самоконтроля для AI-агента

Перед выдачей готового кода или внесением правок проверьте:
- [ ] Все цифры, цены и заголовки оформлены шрифтом **Sora** (`font-display`)?
- [ ] Все пояснения, метки и списки оформлены шрифтом **Manrope** (`font-sans`)?
- [ ] Нигде в коде не используется цвет `#000000` или класс `text-black`?
- [ ] Все интерактивные кнопки, степперы и строки списков имеют минимальный размер **$\ge 48$ dp** (основные CTA — **56 dp**)?
- [ ] Карточки имеют скругление `rounded-lg` (8 px), а кнопки и инпуты — `rounded-md` (6 px)?
- [ ] У интерактивных элементов добавлен класс `active:scale-[0.98]`?
- [ ] Нет ли веб-специфичных свойств (`@apply`, `hover:`, CSS Grid нативно)?
