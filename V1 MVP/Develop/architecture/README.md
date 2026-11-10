# Архитектура ядра («V1 MVP»)

> **Статус:** ✅ Утвержденная архитектура ядра  
> **Дата:** Октябрь 2026  
> **Раздел:** Develop / architecture  
> **Периметр:** Ядро V1 MVP (100% Offline-First, Zero-Backend, Zero-Auth)  
> **Регламент ведения:** [`../../Skills/doc-updater/SKILL.md`](file:///F:/Идеи%20и%20MVP/V1%20MVP/Skills/doc-updater/SKILL.md)

---

## 1. Архитектурный манифест V1 MVP

Ядро V1 MVP спроектировано для максимальной надежности, простоты и молниеносного отклика:

1. **100% Offline-First / Zero-Backend:** База данных `expo-sqlite` размещается в локальной защищенной песочнице Android. Приложение не делает ни одного внешнего сетевого вызова ($0/мес на содержание серверов).
2. **Zero-Auth:** Холодный старт приложения занимает $<800$ мс прямо к главному экрану без SMS-кодов, паролей и регистраций.
3. **Реактивный каскад на Zustand:** Изменение цены сырья в кладовой пересчитывает полную себестоимость всех полуфабрикатов и готовых десертов менее чем за $35$ мс в оперативной памяти с асинхронным сбросом в SQLite.
4. **Kitchen First Ergonomics:** Непрерывная работа экрана (`expo-keep-awake`) во время работы на кухне, тактильный отклик (`expo-haptics`) и крупные тач-таргеты $\ge 48-56$ dp.
5. **ACID-надежность SQLite WAL:** Включение режима Write-Ahead Logging гарантирует сохранность данных даже при внезапной разрядке аккумулятора телефона.

---

## 2. Диаграмма архитектуры ядра V1 MVP

```mermaid
flowchart TD
    subgraph UI["Слой представления (Serene UI)"]
        SCREEN1["Пульт цеха<br/>app/(tabs)/index.tsx"]
        SCREEN2["Кладовая сырья<br/>app/(tabs)/pantry.tsx"]
        SCREEN3["Калькулятор<br/>app/(tabs)/desserts.tsx"]
        SCREEN4["Календарь заказов<br/>app/(tabs)/orders.tsx"]
        MODALS["Модалки: PanScaler,<br/>QuotePreview, Paywall"]
    end

    subgraph STATE["Слой состояния (Zustand In-Memory)"]
        STORE["Глобальный Store<br/>(Каскадный пересчет <35 мс)"]
        CALCS["core/calculators<br/>(Упёк 10%, срезка 12%, налог 4/6%)"]
    end

    subgraph STORAGE["Слой персистентности (Локальный)"]
        DAL["Drizzle ORM Facade"]
        SQLITE["expo-sqlite (WAL-режим)<br/>8 таблиц ядра"]
    end

    UI <-->|Действия и селекторы| STORE
    STORE <--> CALCS
    STORE <-->|Асинхронные мутации| DAL
    DAL <-->|SQL транзакции| SQLITE
```

---

## 3. Реестр архитектурных документов ядра

| Документ | Статус | Назначение |
| :--- | :---: | :--- |
| **`core-architecture.md`** | ✅ Базовый | Детальное описание потоков данных, задержек и жизненного цикла ядра. |
| **`state-management.md`** | ✅ Базовый | Архитектура Zustand-слайсов (`pantrySlice`, `dessertSlice`, `orderSlice`). |
| **`sqlite-wal-engine.md`** | ✅ Базовый | Настройки PRAGMA, пул транзакций и защита от сбоев питания. |
