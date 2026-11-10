# Patch Proposal: Alternative Architectural Solutions for Inventory & Cascading Costing

> **Status:** Proposal / Future Architectural Plan (Draft Proposal — recorded without modifications to active codebase)  
> **Date:** September 2026  
> **Section:** Develop / Architecture / Task new patch  
> **Target Features & Screens:** [F-029 (Price History Ledger)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-029-ingredient-price-history-ledger.md), [F-030 (Cascading Recipe Repricing)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-030-ingredient-cascading-impact-repricing.md), [F-031 (Safety Stock & Alerts)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-031-ingredient-safety-stock-alerts.md), [Экран 3.2 (Карточка сырья)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/ingredient-card-screen.md), [Экран 4.1 (Календарь заказов)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/orders-calendar-screen.md)  
> **Purpose:** Detailed architectural plan recording three alternative technical solutions for future review and potential integration after core MVP feature set stabilization.

---

## 1. Introduction & Context

During the specification of the ingredient card ([Экран 3.2](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/ingredient-card-screen.md)) and inflation monitoring pipeline, standard culinary inventory approaches were analyzed, identifying three distinct optimization opportunities for solo craft bakers:
1. **Alternative 1:** «Order-Driven Smart Procurement Checklist» — eliminating the need for tedious manual physical kitchen scale inventory checks.
2. **Alternative 2:** «Moving Weighted Average Cost (WAC)» — smoothing raw material inflation spikes across multi-batch wholesale purchases.
3. **Alternative 3:** «Lazy Stale Pricing Evaluation Worker» — scaling SQLite recalculation throughput when dessert catalogs expand beyond 1,000 SKUs.

---

## 2. Alternative 1: Order-Driven Smart Procurement Checklist

### 2.1. Concept & Problem Definition
Manual on-hand inventory audits ("weighing opened butter packets after baking", "typing 350 g") introduce friction: in over 80% of cases, bakers abandon daily stock logging within 3–4 days, causing database numbers to drift from reality.

Instead of tracking "what is currently resting on the shelf", the system pivots to **demand forecasting derived from scheduled orders**:
- Baker manages the Orders Calendar ([Экран 4.1](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/orders-calendar-screen.md));
- System references structural bill of materials for each cake from technical cards ([Экран 2.2](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/dessert-calculator-screen.md));
- For any upcoming production window (e.g. "Пятница–Воскресенье"), the engine synthesizes an actionable grocery store shopping list.

### 2.2. Demand Aggregation Flow

```mermaid
flowchart LR
    ORDERS["Заказы на неделю<br/>(4 торта 'Красный бархат')"] --> RECI_DECOMP["Развертывание рецептур<br/>(Бисквиты + Крем-чиз)"]
    RECI_DECOMP --> AGGR["Агрегация сырья в SQLite<br/>(SUM(вес * кол-во порций))"]
    AGGR --> SHOP_LIST["Готовый список в магазин:<br/>• Сыр Cremette: 1 800 г (2 ведра)<br/>• Масло 82.5%: 750 г (2 пачки)<br/>• Коробки 24x24: 4 шт"]
```

### 2.3. Demand Aggregation SQL Query
```sql
SELECT 
  i.id AS ingredient_id,
  i.name AS ingredient_name,
  i.unit_type,
  i.package_size,
  SUM(ri.quantity * oi.quantity) AS total_quantity_required,
  CEIL(SUM(ri.quantity * oi.quantity) / i.package_size) AS packs_to_buy
FROM orders o
JOIN order_items oi ON oi.order_id = o.id
JOIN dessert_parts dp ON dp.dessert_id = oi.dessert_id
JOIN recipe_items ri ON ri.sub_recipe_id = dp.sub_recipe_id
JOIN ingredients i ON i.id = ri.ingredient_id
WHERE o.delivery_date BETWEEN :startDate AND :endDate
  AND o.status IN ('confirmed', 'in_progress')
GROUP BY i.id;
```

---

## 3. Alternative 2: Moving Weighted Average Cost (WAC)

### 3.1. Mathematical Model
Core MVP adopts the **Last Purchase Price** method. This shields solo bakers against sudden grocery price hikes during order-by-order procurement. However, for confectioners with mini-stock storage (purchasing chocolate in 10 kg boxes or sugar in 25 kg bags), promotional pricing can distort cost baselines.

Moving Weighted Average Cost formula:
$$P_{WAC} = \frac{\sum_{i=1}^{n} (P_{purchase, i} \times S_{package, i})}{\sum_{i=1}^{n} S_{package, i}}$$

### 3.2. Comparative Analysis

| Dimension | Active Model (Last Price) | Alternative WAC (Weighted Average) |
| :--- | :--- | :--- |
| **Inflation Defense** | Maximum (immediately factors current store shelf price) | Moderate (smooths spikes using older stock reserves) |
| **Cognitive Simplicity** | Zero (intuitive: "bought for 400 ₽ — calculated at 400 ₽") | Moderate (fractional per-gram rates shift non-obviously) |
| **Computational Footprint** | Single field read from `ingredients` table | Historical query on `price_history` with aggregation |
| **Deployment Recommendation** | Default baseline mode | Optional setting in bakery preferences under PRO plan |

---

## 4. Alternative 3: Lazy Stale Pricing Evaluation Worker

### 4.1. Enterprise Scaling Context
Synchronous SQLite cascading updates (`db.transactionAsync`) complete in $<50$ ms for typical micro-bakery databases (<100 recipes). 
When scaled to larger craft workshops with catalogs exceeding 1,000 SKUs, synchronous batch updates on budget Android devices could introduce brief UI stutters (100–300 ms).

### 4.2. Lazy Invalidation Pipeline
1. Updating raw material prices flags linked records in `desserts` as `is_stale_cost = 1`;
2. Recalculation is evaluated **lazily on demand** when opening an individual cake sheet ([Экран 2.2](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Screens/dessert-calculator-screen.md)) or during idle cycles via `InteractionManager.runAfterInteractions()`.

---

## 5. Verification & Integration Plan

Following the completion of MVP documentation:
- [ ] Evaluate demand for the "Calendar-Driven Shopping List" through user interviews;
- [ ] Assess user appetite for optional WAC mode among wholesale batch confectioners;
- [ ] Benchmark SQLite cascade execution on 500+ synthetic recipes across entry-level Android test devices.
