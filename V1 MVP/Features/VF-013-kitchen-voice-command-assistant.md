# VF-013: Kitchen Voice Command Assistant («Свободные руки на кухне»)

> **Status:** Approved for V1 MVP (Release Expansion)  
> **Date:** December 2026  
> **Section:** Features / Kitchen Ergonomics  
> **Screen Implementation:** All application screens ([Screens/Readme.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/Screens/Readme.md)) & Voice Overlay  
> **Traceability:** [Develop/Stack.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/Develop/Stack.md), [task-16-vf013-kitchen-voice-command-assistant.md](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/Develop/Tasks/task-16-vf013-kitchen-voice-command-assistant.md)

---

## 1. Concept and Value Justification (VKP and IFR)

* **Market Problem:** During cake assembly, caramel cooking, or cream whipping, a pastry chef's hands are coated in flour, ganache, or wearing nitrile gloves. Tapping a smartphone screen to check butter cost, rescale a baking pan from 16 to 22 cm, or note a client's allergy requires taking gloves off and washing hands (losing 3–5 minutes per cake, up to 40 minutes per shift).
* **Zero-API Architectural Constraint:** Paid cloud LLM/AI APIs violate the V1 MVP Zero-Backend ($0/mo) and 100% Offline-First manifesto, while heavy local neural ONNX embedding models bloat the APK by +120–180 MB and risk OOM crashes on budget Android phones.
* **Ideal Final Result (IFR):** The pastry chef taps a single oversized microphone button ($\ge 48 \times 48$ dp) and speaks naturally in Russian. Free native OS speech recognition (`@jamsch/expo-speech-recognition`) captures the entire continuous phrase, an algorithmic semantic scoring engine + Russian pastry synonym dictionary + SQLite FTS5 extracts intent/parameters in $<15$ ms with $+0$ MB APK bloat, executes the workflow (or proposes Top-2/Top-3 smart action buttons when phrased conversationally without trigger words), and responds aloud offline via `expo-speech`.

---

## 2. User Story

> **As a** pastry chef mixing sponge batter with both hands dirty,  
> **I want** to control navigation, pan rescaling, ingredient price lookups, oral kitchen math, and client order notes by speaking naturally in Russian,  
> **So that** I can get instant calculations, voice answers, or smart suggested actions without touching the screen with sticky hands or paying for cloud AI.

---

## 3. Core Voice Command & Semantic Fallback Architecture

```mermaid
flowchart TD
    MIC["🎙️ Нажатие микрофона (≥ 48 dp)"] --> STT["1. Нативный STT движок ОС<br/>(@jamsch/expo-speech-recognition)<br/>Свободное распознавание всей фразы"]
    STT -->|Живой текст на русском| NORM["2. Лингвистический нормализатор<br/>(Числительные ➔ цифры, стемминг, очистка стоп-слов)"]
    NORM --> PARSE{"3. Алгоритмический NLU парсер + SQLite FTS5<br/>(Оценка уверенности 0..100%)"}
    
    PARSE -->|"Уверенность ≥ 80%<br/>(Чёткий интент)"| EXEC["4А. Прямое выполнение действия<br/>(Роутер / Pan Scaler / Расчет / SQLite / Звонок)"]
    PARSE -->|"Уверенность 35%..79%<br/>(Живая речь без точных ключей)"| SUGGEST["4Б. Умные кнопки-предложения (Топ-2/3)<br/>Крупные карточки ≥ 56 dp с подтверждением"]
    PARSE -->|"Есть имя клиента или заметка<br/>без команды"| DICTATE["4В. Режим диктовки заметки<br/>Предложение сохранить в decorNotes заказа"]
    
    EXEC & SUGGEST & DICTATE --> TTS["5. Офлайн голосовой ответ (expo-speech)<br/>+ Heavy Haptics подтверждение"]
```

---

## 4. Culinary Command Vocabulary & Semantic Scoring Groups

Technical jargon (such as «Скейлер» or «Геометрия») is completely replaced with natural kitchen speech:

1. **Навигация по экранам (7 экранов ядра):**
   * *Кладовая:* «Открой кладовую», «Ингредиенты», «Склад сырья», «Почём продукты».
   * *Калькулятор:* «Посчитай торт», «Калькулятор», «Новый расчёт», «Сколько выйдет десерт».
   * *Пересчёт формы:* «Пересчитай форму», «Другой диаметр», «Размер формы», «Пересчитай рецепт», «Увеличь торт», «Уменьши торт», «На форму побольше/поменьше».
   * *Заказы / Календарь / Настройки / Главная:* «Заказы», «Журнал», «Календарь», «Что сегодня отдавать», «Настройки», «Реквизиты СБП», «Главная».
2. **Параметрический пересчёт (Диаметр, противни, потери, тара, маржа):**
   * *Формы:* «Переведи с 16 на 22», «Форма 22 вместо 18», «У меня кольцо 20 сантиметров», «Противень 30 на 40», «Сколько яиц на 22 форму?».
   * *Упёк и срезка / Упаковка / Маржа:* «Упёк десять срезка двенадцать», «Стандартная коробка», «Упаковка 280», «Маржа пятьдесят процентов».
3. **Быстрый поиск в SQLite + FTS5 (Цены и инфляция):**
   * *Цены сырья:* «Сколько стоит масло?», «Цена творожного сыра Cremette» (нечеткий поиск Левенштейна + FTS5).
   * *Алерты:* «Что подорожало?», «Какие цены выросли?».
4. **Коммуникации, выдача на весах, диктовка заметок и устный расчёт:**
   * *Заказы и связь:* «Что сегодня отдавать?», «Позвони Анне», «Напиши в WhatsApp Анне», «Торт готов».
   * *Выдача на весах:* «Зафиксируй вес две тысячи сто двадцать грамм» ➔ расчёт буфера $\pm 150$ г.
   * *Диктовка заметки в заказ:* «Запиши к заказу Марины: добавить вишню и без орехов» ➔ либо при свободной фразе с именем клиента из базы предлагает: `[ 📝 Добавить в заметку к заказу Марины ]`.
   * *Устный расчёт вслух:* «Сколько будет 250 грамм муки умножить на полтора?», «Упёк 10 процентов от 600 грамм» ➔ считает и отвечает голосом без смены экрана.

---

## 5. Acceptance Criteria

1. **AC-1 (100% Offline & Zero API Cost):** Voice parsing, semantic suggestion scoring, SQLite FTS5 search, and TTS responses (`expo-speech`) operate with zero external paid APIs and zero network dependencies during processing.
2. **AC-2 (Natural Russian Number & Kitchen Parsing):** Spoken Russian numerals («двадцать два», «полтора килограмма», «две тысячи сто») accurately normalize into numeric parameters (`22`, `1.5`, `2100`).
3. **AC-3 (Conversational Semantic Fallback):** Any free-form phrase without exact command triggers produces ranked Top-2/Top-3 contextually relevant oversized action buttons ($\ge 56$ dp) within $<15$ ms and offers to save client notes when a customer name is detected.
4. **AC-4 (No Jargon):** Kitchen prompts, voice responses, and UI hints exclusively use natural baker terms («Пересчитай форму», «Другой диаметр», «Увеличь рецепт») without «Скейлер» or «Геометрия».
5. **AC-5 (Kitchen Ergonomics):** Voice activation button is $\ge 48 \times 48$ dp, all suggested action buttons in the overlay are $\ge 56$ dp, and recognition states trigger appropriate Heavy/Success/Warning Haptics without `#000000` colors.

---

## 6. Related Entities

* [Task 16: Kitchen Voice Command Engine (`VF-013`)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/Develop/Tasks/task-16-vf013-kitchen-voice-command-assistant.md)
* [Master Implementation Plan V1 MVP](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/Develop/Plans/master-implementation-plan.md)
* [VF-012: Kitchen Guard Screen Wake Lock & Haptics](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/Features/VF-012-kitchen-guard-screen-wake-lock.md)
