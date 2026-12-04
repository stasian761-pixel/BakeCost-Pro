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
* **Ideal Final Result (IFR):** The pastry chef taps a single oversized microphone button ($\ge 48 \times 48$ dp) and speaks naturally in Russian at up to $0.5\text{ m}$ distance. Free native OS speech recognition (`expo-speech-recognition`) captures up to 5 alternatives with extended silence windows, a lightweight O(L) noise/phonetic cleaner + sparse TF-IDF 3-gram vector index in RAM (`< 2 ms`, no SQLite FTS5 per-query rebuilds, optimized for 2–3 GB RAM smartphones) resolves either direct features (`VF-01..VF-13`) or guides the chef via a gender-aware conversational state machine without text-chat clutter, and responds aloud offline via `expo-speech` (Female «Алёна» / Male «Дмитрий»).

---

## 2. User Story

> **As a** pastry chef mixing sponge batter with both hands dirty,  
> **I want** to control navigation, pan rescaling, ingredient price lookups, oral kitchen math, and client order notes by speaking naturally in Russian,  
> **So that** I can get instant calculations, voice answers, or smart suggested actions without touching the screen with sticky hands or paying for cloud AI.

---

## 3. Core Voice Command, Conversational Dialog & Vector Engine Architecture

```mermaid
flowchart TD
    MIC["🎙️ Нажатие микрофона (≥ 48 dp, изолированный Zustand-стор)"] --> STT["1. Нативный STT движок ОС (expo-speech-recognition)<br/>maxAlternatives: 5 · паузы 4500/3000/2200 мс · 230 мс после TTS"]
    STT -->|Текст на русском| CLEAN["2. Лёгкий шумоочиститель + фонетический нормализатор<br/>(без тяжёлого DSP в JS, до 0,5 м)"]
    CLEAN --> PARSE{"3. Единая матрица фич VF-01..VF-13<br/>+ Косинусный векторный индекс в ОЗУ (< 2 мс)"}

    PARSE -->|"Чёткий интент (≥ 80%)"| SAVE_CHECK{"Затрагивает рецепт / вес / слои?"}
    PARSE -->|"«Добавь / Внеси X»"| ADD_CLS["🧠 voice-add-classifier + RAM-кэш БД<br/>(Поиск категории + новый / новое / новую)"]
    ADD_CLS -->|"Категория неясна"| ASK_CAT["❓ Заготовка, Кладовая, Десерт или Заказ?"]
    ASK_CAT --> CRUD_ASK
    ADD_CLS -->|"Категория определена"| CRUD_ASK["⚖️ Будем редактировать или создаём новый/новое/новую?"]
    CRUD_ASK -->|"Создать"| EXEC
    CRUD_ASK -->|"Редактировать"| SAVE_CHECK
    PARSE -->|"1-й сбой"| RETRY["🔁 «Я не понял(а) фразу, можете повторить?»<br/>+ Авто-включение микрофона"]
    RETRY -->|"2-й сбой"| FALLBACK{"Тишина или сложная цель?"}
    FALLBACK -->|"Тишина/шум"| VAR["📂 «Предложить вам варианты?»<br/>➔ Заказы / Десерты / Кладовая<br/>➔ Создание / Редактирование ➔ Параметр"]
    FALLBACK -->|"Слова есть (цель)"| CHUNK["🧩 Чанкер + Цепочка зависимостей<br/>(Вес ➔ Заготовка/Тип/Влага ➔ Сырьё ➔ Расчёт)"]

    SAVE_CHECK -->|"ДА"| GUARD["🛡️ «Перезаполнить поля с сохранением в основной рецепт<br/>или просто заполнить поля для проверки?»"]
    SAVE_CHECK -->|"НЕТ"| EXEC["⚡ Выполнение + TTS (Алёна / Дмитрий)"]
    CHUNK --> GUARD
    GUARD -->|"Для проверки"| PREVIEW["👁️ voiceSaveMode=preview (без записи в SQLite)"]
    GUARD -->|"С сохранением"| COMMIT["💾 voiceSaveMode=save (обновление в SQLite)"]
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
3. **AC-3 (Conversational Dialog Machine, Add/Insert Classifier & Goal Chunking):** Pure voice overlay (no text-chat input box) provides a gender-inflected multi-turn state machine (`retry_after_miss` -> `offer_variants` / `ask_goal` -> section `Заказы/Десерты/Кладовая` -> `Создание/Редактирование` -> parameter) plus an add/insert classifier (`voice-add-classifier.ts`: `clarify_add_category` -> `confirm_create_or_edit` with DB RAM check and grammatical gender `новый / новое / новую`), guaranteed startup spoken acknowledgment on recognized triggers, automatic hands-free mic restart (`isSpeakingAsync()` check + `230 ms` anti-echo guard), semantic clause chunking (`splitIntoSemanticChunks`), and RAM vector lookup (`< 5 ms`).
4. **AC-4 (Recipe Protection Confirmation & No Jargon):** Any recipe/weight/layers/losses edit asks *«Перезаполнить поля с сохранением в основной рецепт или просто заполнить поля для проверки?»* (`voiceSaveMode='preview' | 'save'`), and all UI hints exclusively use baker terminology without «Скейлер» or «Геометрия».
5. **AC-5 (Low-RAM Performance & Kitchen Ergonomics):** Voice state is isolated in `useKitchenVoiceStore` (`0` Dashboard re-renders), volume level updates are quantized (`250 ms`), catalogs cache in RAM via `voice-cache-bus.ts` (instead of per-query FTS5 rebuilds), `desserts.tsx`/`orders.tsx` use virtualized `<FlatList>`, buttons are $\ge 48 / 56$ dp, with zero `#000000` colors.
6. **AC-6 (Natural Neural Male & Female Voices without Cutoff):** Users can switch between Female («Алёна») and Male («Дмитрий») offline Russian voices in Settings (saved in SQLite) or by voice command. `selectBestRussianVoiceWithMeta` prioritizes `Enhanced`/neural system voices over legacy `-local` packs, avoids caching empty cold-start voice lists, calibrates stress/intonation (`YO_STRESS_REPLACEMENTS`), and anchors playback timers to `onStart` + `Speech.isSpeakingAsync()` so responses speak completely without cutting off after two words.

---

## 6. Related Entities

* [Task 16: Kitchen Voice Command Engine (`VF-013`)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/Develop/Tasks/task-16-vf013-kitchen-voice-command-assistant.md)
* [Master Implementation Plan V1 MVP](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/Develop/Plans/master-implementation-plan.md)
* [VF-012: Kitchen Guard Screen Wake Lock & Haptics](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/Features/VF-012-kitchen-guard-screen-wake-lock.md)
