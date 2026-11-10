---
name: docs
description: >-
  Регламент структуры и правила ведения проектной документации в 'F:\Идеи и MVP\AI Docs'.
  Используется при поиске существующей документации и создании новых файлов по разделам
  с соблюдением принципов «одна сущность = один файл» и изоляции разработки от маркетинга.
---

# Регламент структуры документации («BakeCost Pro»)

Данный навык (вызываемый командой `/docs`) регламентирует структуру хранения документации проекта в каталоге `F:\Идеи и MVP\AI Docs`.

---

## 1. Фундаментальные принципы

1. **Один файл — одна тема/сущность:**
   - Каждый файл посвящен строго одной сущности (одному компоненту, одному экрану, одной фиче, одной модели).
   - Запрещено объединять несколько сущностей в один документ.
2. **Разделение сфер (Разработка vs Маркетинг):**
   - **Маркетинг (`Marketing/`):** рынок, сегменты ЦА (ICP), боли кондитеров, юнит-экономика, финансовые цели, каналы продвижения. Никакого программного кода, схем БД и деталей UI.
   - **Разработка (`Develop/`, `Features/`, `Screens/`, `Design/`):** архитектура, стек, схемы таблиц SQLite, компоненты, экраны навигации Expo Router, критерии приемки (AC). Никаких маркетинговых воронок и кастдевов.

---

## 2. Карта разделов и назначение всех папок

```
F:\Идеи и MVP\AI Docs/
├── Design/                         # [В резерве] Дизайн-система, эргономика Kitchen UI (крупные тач-таргеты >= 48dp)
├── Develop/                        # Техническая спецификация разработки
│   ├── Architecture/               # [В резерве] Схемы SQLite, миграции Drizzle, Offline-First, S3-бэкап, Zustand
│   ├── Components/                 # [В резерве] Спецификации компонентов (PanScaler, MaxQuoteCard, VoiceMic)
│   └── Stack.md                    # Утвержденный технический стек (Expo SDK 52+, SQLite, Zustand)
├── Features/                       # PRD и спецификации фичей (1 фича = 1 файл)
│   └── voice-kitchen-assistant.md  # УТП: Голосовой ассистент «Hands-Free Кухня»
├── Marketing/                      # Маркетинг, аналитика и исследования рынка
│   ├── Customer profile/           # Портреты идеального покупателя (ICP), сегменты кондитеров
│   ├── Idea/                       # Концепт продукта, УТП, юнит-экономика, тарифы (Free vs PRO)
│   ├── Market search/              # Исследования рынка (TAM/SAM/SOM), конкуренты, спрос
│   └── Pain CA/                    # Анализ болей ЦА (инфляция масла/сыра, потери упёка, упаковка)
└── Screens/                        # Навигация и спецификации экранов приложения
    ├── Readme.md                   # Мастер-карта и спецификация всех экранов MVP 0.1–7.3 (Expo Router)
    └── Readme-en.md                # Спецификация экранов на английском языке
```

---

## 3. Маршрутизация: где искать и создавать файлы

| Задача / Тип сущности | Где искать существующее | Где создавать новый файл |
| :--- | :--- | :--- |
| Дизайн, цвета, шрифты, эргономика для кухни | `AI Docs/Design/` | `AI Docs/Design/<topic-name>.md` |
| Технологический стек, базовые библиотеки | `AI Docs/Develop/Stack.md` | Вносить в `Stack.md` или `Develop/<topic>.md` |
| Схема БД SQLite, Drizzle ORM, S3-бэкап | `AI Docs/Develop/Architecture/` | `AI Docs/Develop/Architecture/<schema>.md` |
| Программный компонент / виджет / калькулятор | `AI Docs/Develop/Components/` | `AI Docs/Develop/Components/<component>.md` |
| Новая фича приложения (PRD, User Story, AC) | `AI Docs/Features/` | `AI Docs/Features/<feature-name>.md` |
| Портрет клиента, сегментация, ICP, JTBD | `AI Docs/Marketing/Customer profile/`| `AI Docs/Marketing/Customer profile/<icp>.md` |
| Концепт продукта, бизнес-модель, тарифы | `AI Docs/Marketing/Idea/` | `AI Docs/Marketing/Idea/<concept>.md` |
| Исследования рынка, конкуренты, спрос | `AI Docs/Marketing/Market search/` | `AI Docs/Marketing/Market search/<research>.md`|
| Боли, страхи, инфляция сырья | `AI Docs/Marketing/Pain CA/` | `AI Docs/Marketing/Pain CA/<pain-name>.md` |
| Новый экран приложения или флоу навигации | `AI Docs/Screens/Readme.md` | `AI Docs/Screens/<screen-name>.md` |

Полная версия регламента: [documentation-rules.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/%D0%9F%D1%80%D0%B0%D0%B2%D0%B8%D0%BB%D0%B0%20%D0%B8%20%D1%81%D0%BA%D0%B8%D0%BB%D1%8B/Rule/documentation-rules.md)
