# Task 13: Implementation of Chronological Orders Calendar and Deadline Tracker (VF-011)

> **Статус:** 📋 Готово к реализации  
> **Дата:** Октябрь 2026  
> **Раздел:** Develop / Tasks  
> **Связанная фича:** [VF-011: Chronological Orders Calendar](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/Features/VF-011-chronological-orders-calendar.md)  
> **Целевые экраны:**  
> * [Screen 4: Календарь заказов и дедлайнов](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/Screens/orders-calendar-screen.md)  
> * [Screen 1: Главный операционный дашборд](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/Screens/daily-operations-dashboard-screen.md)  
> * [Screen 5.2: Генератор сметы Max (PNG)](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/Screens/quote-preview-screen.md)  
> **Связанные таблицы БД:**  
> * [`orders`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/Develop/Data%20Base/07-orders.md)  
> * [`desserts`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/Develop/Data%20Base/05-desserts.md)  
> * 📄 [Технический стек: Develop/Stack.md](file:///F:/Идеи%20и%20MVP/V1%20MVP/Develop/Stack.md)  
> **Назначение:** Реализация хронологической ленты заказов с группировкой по дням, индикацией срочности (<2 часов — пульсирующий бейдж), контролем задатка и доплаты, и быстрыми кнопками связи с клиентом (`tel:` и `whatsapp://`).

---

## 1. Цель задачи и бизнес-ценность

Пятница и суббота — пиковые дни для кондитера (от 5 до 8 заказов за 36 часов). Заказы разрознены: директ соцсетей, переписки в WhatsApp, бумажные стикеры на холодильнике. Возникают критические риски:
1. Забыли заранее выпечь бисквит (бисквиту требуется стабилизация в пленке минимум 8 часов);
2. Перепутали время самовывоза (заказчик уже у двери в 11:00, а торт еще не выровнен финишным кремом);
3. Забыли взять остаток оплаты при передаче коробки (чистый убыток 1 500–2 500 ₽).

**Идеальный конечный результат (ИКР):**
Единая хронологическая лента дедлайнов с контрастными бейджами статусов оплаты («Задаток 50% внесен», «К доплате: 1 925 ₽»), пульсирующим сигналом тревоги за 2 часа до выдачи, кнопками быстрого звонка и WhatsApp в 1 тап и моментальной фиксацией выдачи.

---

## 2. Архитектурное решение

### 2.1. Логика хронологии и группировки (dayjs / ru)

```typescript
// src/core/services/orders-calendar-service.ts
import { ExpoSQLiteDatabase } from 'drizzle-orm/expo-sqlite';
import { eq, desc, asc, and, isNull } from 'drizzle-orm';
import { orders, desserts } from '@/core/database/schema';
import dayjs from 'dayjs';
import 'dayjs/locale/ru';
import isToday from 'dayjs/plugin/isToday';
import isTomorrow from 'dayjs/plugin/isTomorrow';

dayjs.locale('ru');
dayjs.extend(isToday);
dayjs.extend(isTomorrow);

export interface CalendarOrderCard {
  id: string;
  orderNumber: string;
  clientName: string;
  clientPhone: string | null;
  dessertTitle: string;
  dueDate: string; // ISO
  dueTimeFormatted: string; // '16:00'
  dueDateFormatted: string; // '14 октября, Суббота'
  agreedPriceRub: number;
  depositPaidRub: number;
  isDepositPaid: boolean;
  remainingBalanceRub: number;
  isFullyPaid: boolean;
  status: 'inquiry' | 'confirmed' | 'baking' | 'stabilization' | 'decorating' | 'ready' | 'delivered' | 'cancelled';
  urgencyLevel: 'urgent' | 'warning' | 'normal' | 'overdue';
  hoursUntilDue: number;
}

export interface CalendarSection {
  title: string;
  dateKey: 'today' | 'tomorrow' | 'upcoming' | 'overdue';
  totalCakesCount: number;
  totalRevenueRub: number;
  orders: CalendarOrderCard[];
}

/** Вычисление уровня срочности заказа */
export function determineUrgency(dueDateIso: string, isDelivered: boolean): { level: CalendarOrderCard['urgencyLevel']; hoursLeft: number } {
  if (isDelivered) return { level: 'normal', hoursLeft: 999 };

  const due = dayjs(dueDateIso);
  const now = dayjs();
  const hoursLeft = due.diff(now, 'hour');

  if (due.isBefore(now)) {
    return { level: 'overdue', hoursLeft };
  }
  if (hoursLeft <= 2) {
    return { level: 'urgent', hoursLeft }; // Пульсирующий бейдж < 2 часов
  }
  if (hoursLeft <= 6) {
    return { level: 'warning', hoursLeft }; // Оранжевый бейдж < 6 часов
  }
  return { level: 'normal', hoursLeft };
}

/** Загрузка заказов из SQLite и формирование хронологических секций */
export async function getChronologicalOrders(
  db: ExpoSQLiteDatabase
): Promise<CalendarSection[]> {
  const rawOrders = await db
    .select({
      id: orders.id,
      orderNumber: orders.orderNumber,
      clientName: orders.clientName,
      clientPhone: orders.clientPhone,
      dessertTitleSnapshot: orders.dessertTitleSnapshot,
      dessertName: desserts.name,
      dueDate: orders.dueDate,
      agreedPriceRub: orders.agreedPriceRub,
      depositPaidRub: orders.depositPaidRub,
      isDepositPaid: orders.isDepositPaid,
      finalPaymentRub: orders.finalPaymentRub,
      isFullyPaid: orders.isFullyPaid,
      status: orders.status,
    })
    .from(orders)
    .leftJoin(desserts, eq(orders.dessertId, desserts.id))
    .where(isNull(orders.deletedAt))
    .orderBy(asc(orders.dueDate));

  const todayList: CalendarOrderCard[] = [];
  const tomorrowList: CalendarOrderCard[] = [];
  const upcomingList: CalendarOrderCard[] = [];
  const overdueList: CalendarOrderCard[] = [];

  for (const item of rawOrders) {
    const due = dayjs(item.dueDate);
    const isDelivered = item.status === 'delivered';
    const urgency = determineUrgency(item.dueDate, isDelivered);
    const remainingBalanceRub = Math.max(0, item.agreedPriceRub - item.depositPaidRub);

    const card: CalendarOrderCard = {
      id: item.id,
      orderNumber: item.orderNumber,
      clientName: item.clientName,
      clientPhone: item.clientPhone,
      dessertTitle: item.dessertTitleSnapshot || item.dessertName || 'Пользовательский заказ',
      dueDate: item.dueDate,
      dueTimeFormatted: due.format('HH:mm'),
      dueDateFormatted: due.format('D MMMM, dddd'),
      agreedPriceRub: item.agreedPriceRub,
      depositPaidRub: item.depositPaidRub,
      isDepositPaid: item.isDepositPaid,
      remainingBalanceRub,
      isFullyPaid: item.isFullyPaid,
      status: item.status,
      urgencyLevel: urgency.level,
      hoursUntilDue: urgency.hoursLeft,
    };

    if (urgency.level === 'overdue' && !isDelivered) {
      overdueList.push(card);
    } else if (isToday(due)) {
      todayList.push(card);
    } else if (isTomorrow(due)) {
      tomorrowList.push(card);
    } else {
      upcomingList.push(card);
    }
  }

  const sections: CalendarSection[] = [];

  if (overdueList.length > 0) {
    sections.push({
      title: '⚠️ ПРОСРОЧЕНО — ТРЕБУЕТ ВНИМАНИЯ',
      dateKey: 'overdue',
      totalCakesCount: overdueList.length,
      totalRevenueRub: overdueList.reduce((acc, o) => acc + o.agreedPriceRub, 0),
      orders: overdueList,
    });
  }

  sections.push({
    title: `СЕГОДНЯ (${dayjs().format('D MMMM')})`,
    dateKey: 'today',
    totalCakesCount: todayList.length,
    totalRevenueRub: todayList.reduce((acc, o) => acc + o.agreedPriceRub, 0),
    orders: todayList,
  });

  sections.push({
    title: 'ЗАВТРА',
    dateKey: 'tomorrow',
    totalCakesCount: tomorrowList.length,
    totalRevenueRub: tomorrowList.reduce((acc, o) => acc + o.agreedPriceRub, 0),
    orders: tomorrowList,
  });

  if (upcomingList.length > 0) {
    sections.push({
      title: 'ПОЗЖЕ НА ЭТОЙ НЕДЕЛЕ',
      dateKey: 'upcoming',
      totalCakesCount: upcomingList.length,
      totalRevenueRub: upcomingList.reduce((acc, o) => acc + o.agreedPriceRub, 0),
      orders: upcomingList,
    });
  }

  return sections;
}
```

### 2.2. Быстрые коммуникации через `expo-linking`

```typescript
// src/core/services/client-contact-service.ts
import * as Linking from 'expo-linking';
import { Alert } from 'react-native';

export function makePhoneCall(phone: string | null) {
  if (!phone) {
    Alert.alert('Номер не указан', 'В заказе отсутствует контактный номер телефона.');
    return;
  }
  const cleanNumber = phone.replace(/[^0-9+]/g, '');
  Linking.openURL(`tel:${cleanNumber}`);
}

export function openWhatsAppChat(phone: string | null, clientName: string, orderNumber: string) {
  if (!phone) {
    Alert.alert('Номер не указан', 'В заказе отсутствует контактный номер телефона для WhatsApp.');
    return;
  }
  const cleanNumber = phone.replace(/\D/g, '');
  const message = encodeURIComponent(
    `Здравствуйте, ${clientName}! По поводу вашего заказа #${orderNumber} в кондитерской:`
  );
  Linking.openURL(`whatsapp://send?phone=${cleanNumber}&text=${message}`).catch(() => {
    // Fallback на браузерную ссылку, если приложение не установлено
    Linking.openURL(`https://wa.me/${cleanNumber}?text=${message}`);
  });
}
```

---

## 3. Пошаговый план реализации

### Шаг 1: Сервисные модули календаря и контактов
- Создать `src/core/services/orders-calendar-service.ts` и `src/core/services/client-contact-service.ts`.
- Реализовать классификацию срочности (<2 часов = пульсация, <6 часов = предупреждение).
- Протестировать группировку заказов по дням с русской локализацией `dayjs` (`ru`).

### Шаг 2: Верстка карточки заказа в ленте
- Создать компонент `src/components/calendar/OrderCardItem.tsx`:
  - Крупное время выдачи (например, `16:00`);
  - Имя клиента и название торта;
  - Пульсирующий красный бейдж `СРОЧНО: <2 ЧАСОВ` (`animate-pulse`);
  - Статус платежа:
    - Зеленый бейдж: `✓ Задаток 50% (1 925 ₽)`;
    - Оранжевый бейдж: `⚠️ Остаток к доплате: 1 925 ₽`;
  - Кнопки быстрых действий с высотой $\ge 48$ dp:
    - `[ 📞 Позвонить ]` (вызов `tel:`);
    - `[ 💬 WhatsApp ]` (вызов `whatsapp://send`);
    - `[ ⚖️ Выдать ]` (переход к фиксации веса и закрытию заказа).

### Шаг 3: Экран календаря заказов (Screen 4)
- В `app/(tabs)/orders.tsx` отрисовать `SectionList` с поддержкой Pull-to-Refresh.
- В шапке каждой секции отображать счетчик тортов: *«СЕГОДНЯ — 3 торта на сумму 11 400 ₽»*.
- Добавить фильтр: `[ Все ] [ В работе ] [ Готовы ] [ Выданы ]`.

### Шаг 4: Интеграция с Task 09 (Взвешивание при передаче)
- По тапу на кнопку `[ ⚖️ Выдать ]` открывать модальное окно:
  - Ввод фактического веса с весов;
  - Подтверждение получения остатка доплаты;
  - Кнопка `«Заказ выдан и полностью оплачен»` ➔ статус `delivered`, `is_fully_paid = 1`, `settled_at = now()`.

---

## 4. Граничные случаи (Edge Cases)

1. **Заказ без телефона (лид из соцсетей):** Кнопки звонка и WhatsApp скрываются или отображаются в неактивном состоянии с иконкой замка, не блокируя работу с заказом.
2. **Просроченный заказ (время выдачи прошло, но статус не `delivered`):** Автоматически поднимается в верхнюю тревожную секцию `⚠️ ПРОСРОЧЕНО` с красной рамкой.
3. **Смена часового пояса:** Все временные метки хранятся в ISO-8601 UTC в SQLite, а отображаются в локальном поясе кондитера через нативный JavaScript `Date`.

---

## 5. Критерии приемки (Acceptance Criteria)

- **AC-1:** Заказы отсортированы строго по времени дедлайна (`due_date ASC`).
- **AC-2:** При дедлайне менее чем через 2 часа карточка отображает пульсирующий красный бейдж срочности.
- **AC-3:** Нажатие на кнопку «Позвонить» запускает нативный телефонный диалер ОС Android.
- **AC-4:** Нажатие на «WhatsApp» открывает чат с клиентом с предзаполненным приветствием и номером заказа.
- **AC-5:** Подтверждение выдачи заказа фиксирует доплату и обновляет статус заказа на `delivered` без перезагрузки экрана.

---

## 6. Definition of Done (DoD)

- [ ] Модуль `orders-calendar-service.ts` протестирован на граничных датах (сегодня, завтра, прошлая неделя).
- [ ] Все тач-таргеты соответствуют стандарту кухни ($\ge 48$ dp).
- [ ] Реактивное обновление: при создании заказа из калькулятора он мгновенно появляется в календаре.
- [ ] Работает 100% офлайн (звонки и WhatsApp открываются через нативные интенты ОС).
