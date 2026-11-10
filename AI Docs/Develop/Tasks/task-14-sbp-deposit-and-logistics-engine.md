# Task 14: SBP Advance Deposit Engine, Payment Profile & Cake Logistics

> **Status:** Ready for Implementation  
> **Date:** October 2026  
> **Section:** Develop / Tasks (AI Docs)  
> **Purpose:** Implement the pastry chef's SBP payment profile (Screen 7.1), the commercial advance deposit locking flow (30%/50%), order logistics engine with handover rules (Self-Pickup vs Yandex Delivery with AC and floor-mat climate warnings, F-009), and separate two-stage accounting of advance deposits and final handover settlement balances (F-042).  
> **Related Documents:**  
> * 📄 [Database Table Specification (orders): Develop/Data Base/15-orders.md](file:///F:/Идеи%20и%20MVP/AI%20Docs/Develop/Data%20Base/15-orders.md)  
> * 📄 [Database Table Specification (bakery_settings): Develop/Data Base/02-bakery-settings.md](file:///F:/Идеи%20и%20MVP/AI%20Docs/Develop/Data%20Base/02-bakery-settings.md)  
> * 📄 [Screen Specification (Screen 7.1): Screens/bakery-settings-screen.md](file:///F:/Идеи%20и%20MVP/AI%20Docs/Screens/bakery-settings-screen.md)  
> * 📄 [Screen Specification (Screen 4.2): Screens/order-edit-screen.md](file:///F:/Идеи%20и%20MVP/AI%20Docs/Screens/order-edit-screen.md)  
> * 📄 [PRD F-009 (Cake Delivery & Logistics Engine): Features/F-009-delivery-logistics-engine.md](file:///F:/Идеи%20и%20MVP/AI%20Docs/Features/F-009-delivery-logistics-engine.md)  
> * 📄 [PRD F-011 (SBP Direct Payments & Deposit Flow): Features/F-011-sbp-deposit-flow.md](file:///F:/Идеи%20и%20MVP/AI%20Docs/Features/F-011-sbp-deposit-flow.md)  
> * 📄 [PRD F-042 (SBP Deposit & Handover Settlement): Features/F-042-sbp-deposit-handover-settlement.md](file:///F:/Идеи%20и%20MVP/AI%20Docs/Features/F-042-sbp-deposit-handover-settlement.md)  
> * 📄 [Technical Stack Specification: Develop/Stack.md](file:///F:/Идеи%20и%20MVP/AI%20Docs/Develop/Stack.md)  

---

## 1. Goal & Business Context

The two highest-stress operational touchpoints in a custom cake business are **money collection** and **cake transportation**:
1. **The Deposit Booking Problem (No-Shows & Calendar Hoarding):** Clients frequently ask to «hold a date» for Saturday, promising to pay later. Without an upfront binding deposit, clients disappear, leaving the baker with perishable whipped creams and an empty calendar slot. Standardizing immediate advance deposits (typically 50% via Russian Fast Payment System — СБП) protects bakery cash flow and eliminates slot hoarding;
2. **Cake Delivery Integrity Disasters:** Custom multi-tier celebration cakes with delicate cream frosting are fragile. When a client orders a taxi or courier who places the cake box on a slanted backseat or in a hot car without air conditioning, the cake melts or slides, ruining a wedding or birthday. The baker gets blamed. Clear logistics protocols—explicitly contrasting **Self-Pickup (Самовывоз)** with **Courier Delivery (Яндекс Доставка / Достависта)** and warning about climate control and non-slip floor mats—eliminate liability disputes;
3. **Dual Settlement Ledger (Deposit vs Final Handover):** Payments do not arrive as a single lump sum. An order has two distinct financial events:
   - **Stage 1 (Booking):** Advance deposit (30% or 50%) locks the calendar date and transitions status from `inquiry` to `confirmed`;
   - **Stage 2 (Handover):** Final settlement balance is paid when the customer inspects and takes the finished cake (`ready` $\rightarrow$ `delivered`), closing the commercial ledger.

The mission of Task 14 is to build the **SBP Deposit & Logistics Engine**:
- Baker payment profile management in Screen 7.1 (SBP phone, chosen bank, recipient name, default deposit percentage 30%/50%);
- Handover logistics engine supporting Self-Pickup (studio address, time window) and Courier Delivery (Yandex Delivery climate instructions: air-conditioned cabin, flat floor mat);
- Two-stage financial ledger tracking required deposit, paid deposit, remaining final payment, and settlement timestamps in SQLite table `orders`.

---

## 2. Architectural Solution & Technical Specification

```mermaid
flowchart TD
    subgraph PROFILE ["Bakery Settings Profile (Screen 7.1)"]
        PHONE["SBP Phone (+7 999 000-00-00)"]
        BANK["Bank Selection (T-Bank, Sber, VTB, Alfa)"]
        RECIPIENT["Beneficiary Full Name"]
        RATIO["Default Deposit Ratio (30% / 50%)"]
        ADDRESS["Workshop Pickup Address & Parking Hints"]
    end

    subgraph ORDER_LOGISTICS ["Order Setup & Logistics (Screen 4.2)"]
        MODE{"Handover Mode"}
        PICKUP["Self-Pickup: Pickup Window, Address, Free"]
        COURIER["Courier Delivery: Yandex Delivery Rules,<br/>Flat Floor Mat & AC Warnings, Delivery Fee"]
    end

    subgraph FINANCIAL_LEDGER ["Two-Stage Settlement Ledger (F-042)"]
        DEP_REQ["Deposit Required (Agreed Total * Ratio)"]
        DEP_PAID["Deposit Paid -> Locks Slot (Status: Confirmed)"]
        FINAL_BAL["Final Balance (Total - Deposit Paid)"]
        SETTLED["Settled at Handover -> Closed (Status: Delivered)"]
    end

    PROFILE --> ORDER_LOGISTICS
    MODE -->|Самовывоз| PICKUP
    MODE -->|Доставка| COURIER
    ORDER_LOGISTICS --> FINANCIAL_LEDGER
```

---

### 2.1. Handover Logistics & Climate Rules

The logistics engine generates automated customer transport instructions depending on the handover selection:

1. **Self-Pickup Mode (*«Самовывоз»*):**
   - Studio/kitchen address pulled from `bakery_settings` (e.g. *«г. Москва, ул. Ленина, д. 12, подъезд 3, домофон 45»*);
   - Pickup time window (e.g. *«18 октября с 11:00 до 13:00»*);
   - Declared handover cost: $0$ ₽.

2. **Courier Delivery Mode (*«Яндекс Доставка / Достависта»*):**
   - Option A: *«Оплата клиентом по факту вызова курьера по тарифу агрегатора»*;
   - Option B: *«Фиксированная стоимость доставки»* (e.g. 500 ₽ added to order balance);
   - **Automated Transport Integrity Warning:**
     > *⚠️ Правила безопасной доставки торта:*  
     > *1. Только легковой автомобиль с работающим кондиционером (не мотоцикл и не пеший курьер).*  
     > *2. Коробку с тортом перевозить строго на ровном полу перед пассажирским сиденьем на резиновом противоскользящем коврике.*  
     > *3. Категорически запрещено перевозить торт в багажнике или держать на руках на коленях (наклон сиденья вызывает деформацию ярусов).*

---

### 2.2. Settlement Ledger Model & Math (`src/services/orders/orderLedgerService.ts`)

```typescript
// src/services/orders/orderLedgerService.ts
import { db } from '@/db/client';
import { orders } from '@/db/schema/orders';
import { eq } from 'drizzle-orm';

export interface OrderSettlementCalculation {
  agreedPriceRub: number;
  depositRatioPercent: 30 | 50;
  depositRequiredRub: number;
  depositPaidRub: number;
  isDepositPaid: boolean;
  finalPaymentDueRub: number;
  isFullyPaid: boolean;
}

export class OrderLedgerService {
  static calculateSettlement(
    agreedPriceRub: number,
    depositPaidRub: number,
    ratioPercent: 30 | 50 = 50
  ): OrderSettlementCalculation {
    const rawDeposit = agreedPriceRub * (ratioPercent / 100);
    // Rounded to 2 decimal places (kopecks)
    const depositRequiredRub = Math.round(rawDeposit * 100) / 100;
    const isDepositPaid = depositPaidRub >= depositRequiredRub;
    const finalPaymentDueRub = Math.max(0, Math.round((agreedPriceRub - depositPaidRub) * 100) / 100);
    const isFullyPaid = finalPaymentDueRub === 0;

    return {
      agreedPriceRub,
      depositRatioPercent: ratioPercent,
      depositRequiredRub,
      depositPaidRub,
      isDepositPaid,
      finalPaymentDueRub,
      isFullyPaid,
    };
  }

  static async recordDepositPayment(
    orderId: string,
    amountRub: number,
    paymentMethod: 'sbp' | 'cash' | 'card_transfer' = 'sbp'
  ): Promise<void> {
    const now = new Date().toISOString();
    await db
      .update(orders)
      .set({
        depositPaidRub: amountRub,
        isDepositPaid: true,
        depositPaidAt: now,
        status: 'confirmed', // Advance deposit received -> calendar slot locked
        paymentMethod,
        updatedAt: now,
      })
      .where(eq(orders.id, orderId));
  }

  static async recordFinalHandoverSettlement(
    orderId: string,
    finalAmountRub: number
  ): Promise<void> {
    const now = new Date().toISOString();
    await db
      .update(orders)
      .set({
        finalPaymentRub: finalAmountRub,
        isFullyPaid: true,
        settledAt: now,
        status: 'delivered', // Handover complete -> ledger closed
        updatedAt: now,
      })
      .where(eq(orders.id, orderId));
  }
}
```

---

### 2.3. SBP Payment Profile Settings Screen (`app/(tabs)/settings.tsx` - Section 7.1)

```tsx
// src/components/settings/SbpPaymentProfileSection.tsx
import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, Alert } from 'react-native';
import * as Haptics from 'expo-haptics';
import { CreditCard, Landmark, User, MapPin } from 'lucide-react-native';

export const SbpPaymentProfileSection: React.FC = () => {
  const [phone, setPhone] = useState('+7 (999) 000-00-00');
  const [bank, setBank] = useState('Т-Банк (Тинькофф)');
  const [recipient, setRecipient] = useState('Анна Сергеевна М.');
  const [depositRatio, setDepositRatio] = useState<30 | 50>(50);
  const [pickupAddress, setPickupAddress] = useState('г. Москва, ул. Ленина, д. 12, кв. 45');

  const handleSave = () => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    Alert.alert('Сохранено', 'Платежный профиль и адрес самовывоза обновлены.');
  };

  return (
    <View className="bg-neutral-800 rounded-2xl p-4 my-2 border border-neutral-700">
      <View className="flex-row items-center mb-3">
        <CreditCard size={20} color="#F59E0B" className="mr-2" />
        <Text className="text-base font-bold text-white">Платежные реквизиты СБП</Text>
      </View>

      {/* Phone Number */}
      <Text className="text-xs text-neutral-400 mb-1">Номер телефона для переводов</Text>
      <TextInput
        value={phone}
        onChangeText={setPhone}
        keyboardType="phone-pad"
        className="bg-neutral-900 border border-neutral-700 rounded-xl p-3 text-white text-base mb-3"
      />

      {/* Destination Bank */}
      <Text className="text-xs text-neutral-400 mb-1">Банк получателя</Text>
      <TextInput
        value={bank}
        onChangeText={setBank}
        className="bg-neutral-900 border border-neutral-700 rounded-xl p-3 text-white text-base mb-3"
      />

      {/* Beneficiary Name */}
      <Text className="text-xs text-neutral-400 mb-1">ФИО получателя (как в приложении банка)</Text>
      <TextInput
        value={recipient}
        onChangeText={setRecipient}
        className="bg-neutral-900 border border-neutral-700 rounded-xl p-3 text-white text-base mb-3"
      />

      {/* Standard Deposit Ratio Toggle */}
      <Text className="text-xs text-neutral-400 mb-2">Стандартный размер задатка</Text>
      <View className="flex-row mb-4">
        <TouchableOpacity
          onPress={() => setDepositRatio(30)}
          className={`flex-1 py-2.5 rounded-l-xl items-center border ${
            depositRatio === 30 ? 'bg-amber-500 border-amber-400' : 'bg-neutral-700 border-neutral-600'
          }`}
        >
          <Text className={`font-bold ${depositRatio === 30 ? 'text-black' : 'text-white'}`}>30%</Text>
        </TouchableOpacity>
        <TouchableOpacity
          onPress={() => setDepositRatio(50)}
          className={`flex-1 py-2.5 rounded-r-xl items-center border ${
            depositRatio === 50 ? 'bg-amber-500 border-amber-400' : 'bg-neutral-700 border-neutral-600'
          }`}
        >
          <Text className={`font-bold ${depositRatio === 50 ? 'text-black' : 'text-white'}`}>50%</Text>
        </TouchableOpacity>
      </View>

      {/* Workshop Pickup Address */}
      <View className="border-t border-neutral-700 pt-3">
        <View className="flex-row items-center mb-2">
          <MapPin size={18} color="#F59E0B" className="mr-1.5" />
          <Text className="text-sm font-bold text-white">Адрес для самовывоза</Text>
        </View>
        <TextInput
          value={pickupAddress}
          onChangeText={setPickupAddress}
          className="bg-neutral-900 border border-neutral-700 rounded-xl p-3 text-white text-base mb-4"
        />
      </View>

      {/* Save Button */}
      <TouchableOpacity
        onPress={handleSave}
        className="bg-amber-500 py-3 rounded-xl items-center justify-center"
      >
        <Text className="text-base font-bold text-black">Сохранить реквизиты</Text>
      </TouchableOpacity>
    </View>
  );
};
```

---

### 2.4. Order Logistics & Settlement UI (`app/(modals)/order-edit.tsx`)

```tsx
// src/components/orders/OrderLogisticsAndSettlementSection.tsx
import React, { useState } from 'react';
import { View, Text, TouchableOpacity, TextInput } from 'react-native';
import * as Haptics from 'expo-haptics';
import { Truck, Store, AlertTriangle, CheckCircle } from 'lucide-react-native';

interface Props {
  agreedPrice: number;
  depositPaid: number;
  onRecordDeposit: (amount: number) => void;
  onRecordFinalSettlement: (amount: number) => void;
}

export const OrderLogisticsAndSettlementSection: React.FC<Props> = ({
  agreedPrice,
  depositPaid,
  onRecordDeposit,
  onRecordFinalSettlement,
}) => {
  const [deliveryType, setDeliveryType] = useState<'pickup' | 'courier'>('pickup');
  const depositRequired = Math.round(agreedPrice * 0.5);
  const remainingBalance = Math.max(0, agreedPrice - depositPaid);
  const isDepositLocked = depositPaid >= depositRequired;

  return (
    <View className="bg-neutral-800 rounded-2xl p-4 my-2 border border-neutral-700">
      {/* Handover Logistics Selector */}
      <Text className="text-xs font-bold text-neutral-400 uppercase mb-2">СПОСОБ ПЕРЕДАЧИ ДЕСЕРТА</Text>
      <View className="flex-row mb-3">
        <TouchableOpacity
          onPress={() => {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            setDeliveryType('pickup');
          }}
          className={`flex-1 py-3 rounded-l-xl flex-row items-center justify-center border ${
            deliveryType === 'pickup' ? 'bg-amber-500 border-amber-400' : 'bg-neutral-700 border-neutral-600'
          }`}
        >
          <Store size={18} color={deliveryType === 'pickup' ? '#000000' : '#FFFFFF'} className="mr-2" />
          <Text className={`font-bold ${deliveryType === 'pickup' ? 'text-black' : 'text-white'}`}>
            Самовывоз (0 ₽)
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            setDeliveryType('courier');
          }}
          className={`flex-1 py-3 rounded-r-xl flex-row items-center justify-center border ${
            deliveryType === 'courier' ? 'bg-amber-500 border-amber-400' : 'bg-neutral-700 border-neutral-600'
          }`}
        >
          <Truck size={18} color={deliveryType === 'courier' ? '#000000' : '#FFFFFF'} className="mr-2" />
          <Text className={`font-bold ${deliveryType === 'courier' ? 'text-black' : 'text-white'}`}>
            Доставка курьером
          </Text>
        </TouchableOpacity>
      </View>

      {/* Climate Warnings for Courier Delivery (F-009) */}
      {deliveryType === 'courier' && (
        <View className="bg-amber-500/10 border border-amber-500/30 rounded-xl p-3 mb-3">
          <View className="flex-row items-center mb-1">
            <AlertTriangle size={16} color="#F59E0B" className="mr-1.5" />
            <Text className="text-xs font-bold text-amber-400">ПРАВИЛА ТРАНСПОРТИРОВКИ ДЛЯ КУРЬЕРА:</Text>
          </View>
          <Text className="text-xs text-neutral-300 leading-4">
            • Только автомобиль с кондиционером (+18...+20°C).{'\n'}
            • Перевозка строго на полу пассажирского сиденья на коврике (не в багажнике и не на коленях).
          </Text>
        </View>
      )}

      {/* Two-Stage SBP Settlement Box (F-042) */}
      <View className="border-t border-neutral-700 pt-3">
        <Text className="text-xs font-bold text-neutral-400 uppercase mb-2">РАСЧЕТЫ И ЗАДАТОК ПО СБП</Text>

        <View className="flex-row justify-between items-center mb-2">
          <Text className="text-sm text-neutral-300">Итоговая стоимость:</Text>
          <Text className="text-lg font-black text-white">{agreedPrice} ₽</Text>
        </View>

        {/* Stage 1: Advance Deposit */}
        <View className="bg-neutral-900 rounded-xl p-3 mb-2 flex-row justify-between items-center border border-neutral-700">
          <View>
            <Text className="text-xs text-neutral-400">1. Задаток 50% (Бронь даты):</Text>
            <Text className="text-base font-bold text-white">{depositRequired} ₽</Text>
          </View>
          {isDepositLocked ? (
            <View className="flex-row items-center bg-emerald-950/80 px-2.5 py-1.5 rounded-lg border border-emerald-800">
              <CheckCircle size={14} color="#10B981" className="mr-1" />
              <Text className="text-xs font-bold text-emerald-400">Получен ({depositPaid} ₽)</Text>
            </View>
          ) : (
            <TouchableOpacity
              onPress={() => onRecordDeposit(depositRequired)}
              className="bg-amber-500 px-3 py-1.5 rounded-lg"
            >
              <Text className="text-xs font-bold text-black">Отметить получение</Text>
            </TouchableOpacity>
          )}
        </View>

        {/* Stage 2: Final Settlement Balance */}
        <View className="bg-neutral-900 rounded-xl p-3 flex-row justify-between items-center border border-neutral-700">
          <View>
            <Text className="text-xs text-neutral-400">2. Доплата при выдаче:</Text>
            <Text className="text-base font-bold text-amber-400">{remainingBalance} ₽</Text>
          </View>
          {remainingBalance === 0 ? (
            <View className="bg-emerald-950/80 px-2.5 py-1.5 rounded-lg border border-emerald-800">
              <Text className="text-xs font-bold text-emerald-400">Полностью оплачен</Text>
            </View>
          ) : (
            <TouchableOpacity
              onPress={() => onRecordFinalSettlement(remainingBalance)}
              className="bg-neutral-700 px-3 py-1.5 rounded-lg border border-neutral-600"
            >
              <Text className="text-xs font-bold text-white">Закрыть остаток</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>
    </View>
  );
};
```

---

## 3. Step-by-Step Implementation Steps

1. **Step 1: Database Migration & Settings Extension**
   - Verify `bakery_settings` columns: `sbp_phone_number`, `sbp_bank_name`, `sbp_recipient_name`, `default_deposit_ratio_percent`, `pickup_address_text`.
   - Verify `orders` ledger columns: `deposit_required_rub`, `deposit_paid_rub`, `is_deposit_paid`, `final_payment_rub`, `is_fully_paid`.

2. **Step 2: Ledger Math Service (`OrderLedgerService`)**
   - Implement two-stage calculation: $\text{depositRequired} = \text{ROUND}(\text{total} \times 0.5, 2)$, $\text{remaining} = \text{total} - \text{depositPaid}$.
   - Ensure transitions: deposit payment sets `status = 'confirmed'`; final settlement sets `status = 'delivered'`.

3. **Step 3: Screen 7.1 Payment Profile Form**
   - Build `SbpPaymentProfileSection` with phone masking, bank input, and pickup address.

4. **Step 4: Screen 4.2 Logistics & Handover Switcher**
   - Implement toggle: Self-Pickup vs Courier Delivery.
   - Inject mandatory climate and transportation rule banner (F-009) upon selecting Courier.

5. **Step 5: Two-Stage Payment Action Buttons**
   - Provide 1-tap buttons: `[Отметить получение задатка]` and `[Закрыть остаток при передаче]`.

---

## 4. Edge Cases & Error Handling

1. **Overpayment on Advance Deposit:**
   - *Condition:* Client mistakenly transfers $3,000$ ₽ instead of $2,745$ ₽.
   - *Handling:* Ledger credits exact received amount; remaining balance recalculates dynamically: $\text{finalDue} = \max(0, \text{agreed} - \text{actualPaid})$.
2. **Order Cancellation Before Baking:**
   - *Condition:* Order is cancelled while deposit is already paid.
   - *Handling:* Cancellation dialog presents policy options: Non-refundable holding fee vs Refund via SBP net settlement (F-095).
3. **Weight Overrun Adjustment Upon Handover:**
   - *Condition:* Finished cake weighs $2,280$ g instead of $2,200$ g, increasing total price by $176$ ₽.
   - *Handling:* Final handover balance recalculates dynamically: $\text{newTotal} - \text{depositPaid}$.

---

## 5. Acceptance Criteria (AC)

- **AC-1:** Pastry chef can configure and save SBP phone, destination bank, beneficiary name, and workshop address in Screen 7.1.
- **AC-2:** Changing handover mode to Courier Delivery automatically appends air-conditioning and flat-floor transport warnings to customer quotes.
- **AC-3:** Registering advance deposit locks the calendar slot and sets order status to `confirmed`.
- **AC-4:** Final settlement balance reflects remaining unpaid funds and closes order status to `delivered` upon receipt.
- **AC-5:** All monetary calculations maintain 2-decimal precision (kopecks) in database records.

---

## 6. Definition of Done (DoD)

- [ ] Unit tests for `OrderLedgerService` pass across multiple payment scenarios.
- [ ] Screen 7.1 and Screen 4.2 forms verified in Expo Go without layout errors.
- [ ] Database triggers and updates execute inside atomic SQLite transactions.
- [ ] Document verified against `AI Docs/Features/task-features.md` and database schemas.
