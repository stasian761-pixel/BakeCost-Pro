# VF-012: Kitchen Guard (Continuous Screen Wake Lock & Heavy Haptics)

> **Status:** Approved for V1 MVP  
> **Date:** September 2026  
> **Section:** Features / Kitchen Ergonomics  
> **Screen Implementation:** All application screens ([Screens/Readme.md](file:///F:/Идеи%20и%20MVP/V1%20MVP/Screens/Readme.md))  
> **Traceability from AI Docs:** F-010 (Always-On Kitchen Display Guard), [Stack.md](file:///F:/Идеи%20и%20MVP/V1%20MVP/Develop/Stack.md)  

---

## 1. Concept and Value Justification (VKP and IFR)

* **Market Problem:** During cake assembly and cream whipping, a pastry chef's hands are coated in flour, chocolate ganache, or softened butter. Standard smartphone screen sleep timeouts on iOS and Android are set to 30–60 seconds. As soon as the baker turns around to weigh powdered sugar, the display dims to black. The baker is forced to tap the screen with a knuckle, elbow, or nose tip, smearing cream across the glass and losing track of recipe steps.
* **Ideal Final Result (IFR):** The phone rests on a stand beside the planetary mixer with an always-on illuminated screen. The display never sleeps while the baker is working on the kitchen production line. Every tap is confirmed by a distinct physical haptic tick, providing 100% confirmation of input registered through latex gloves.

---

## 2. User Story

> **As a** pastry chef holding a mixer in one hand and a whisk in the other,  
> **I want** the application screen to remain awake throughout the entire mixing and assembling process,  
> **So that** I never have to tap my phone with soiled fingers or clean butter cream off the glass.

---

## 3. Architectural Specification (`expo-keep-awake` and `expo-haptics`)

### 3.1. Kitchen Mode Screen Wake Lock Hook

Keep-Awake is engaged strictly on active culinary production screens: [dessert-calculator-screen.md](file:///F:/Идеи%20и%20MVP/V1%20MVP/Screens/dessert-calculator-screen.md), [pan-scaler-screen.md](file:///F:/Идеи%20и%20MVP/V1%20MVP/Screens/pan-scaler-screen.md) and recipe card views. Passive screens (dashboard, settings, profile) rely on system screen sleep timeouts to prevent device heating and conserve battery life:

```typescript
// src/core/hooks/useKitchenGuard.ts
import { useEffect } from 'react';
import { useKeepAwake, activateKeepAwakeAsync, deactivateKeepAwakeAsync } from 'expo-keep-awake';
import * as Haptics from 'expo-haptics';
import { AppState, AppStateStatus } from 'react-native';

export const KITCHEN_GUARD_TAG = 'KITCHEN_ACTIVE_SESSION';

/**
 * Keep-Awake hook for baking and weighing screens.
 * Automatically releases the sleep lock when navigating away or backgrounding the app.
 */
export function useKitchenGuard(isKitchenScreenActive: boolean = true) {
  useEffect(() => {
    if (!isKitchenScreenActive) {
      deactivateKeepAwakeAsync(KITCHEN_GUARD_TAG);
      return;
    }

    activateKeepAwakeAsync(KITCHEN_GUARD_TAG);

    const handleAppStateChange = (nextState: AppStateStatus) => {
      if (nextState === 'active') {
        activateKeepAwakeAsync(KITCHEN_GUARD_TAG);
      } else {
        deactivateKeepAwakeAsync(KITCHEN_GUARD_TAG);
      }
    };

    const sub = AppState.addEventListener('change', handleAppStateChange);
    return () => {
      sub.remove();
      deactivateKeepAwakeAsync(KITCHEN_GUARD_TAG);
    };
  }, [isKitchenScreenActive]);
}

export const KitchenFeedback = {
  tapConfirm: () => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium),
  actionSuccess: () => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success),
  warningLimit: () => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning),
  sliderTick: () => Haptics.selectionAsync(),
};
```

---

## 4. Kitchen Ergonomics and Design Standards

* **Contextual Screen Isolation (Battery & Thermal Safety):** Wake lock is active strictly when focused on batter preparation, calculator, and scaler screens. On passive views (dashboard, archive, settings), the screen sleeps normally, preventing accidental battery drain inside an apron pocket.
* **Zero Battery Drain When Backgrounded:** As soon as the app transitions to the background, the screen wake lock is immediately deactivated (`deactivateKeepAwakeAsync`).
* **Tactile Haptic Feedback (Haptics):**
  - Tapping an ingredient or switching pan size — medium impact (`Medium`);
  - Successful cascading repricing ([VF-003](file:///F:/Идеи%20и%20MVP/V1%20MVP/Features/VF-003-cascading-catalog-repricing.md)) — double triumphant vibration (`Success`);
  - Approaching free tier cake quota limits — gentle warning (`Warning`).
* **Minimum Touch Target Dimensions:** All interactive elements maintain touch target bounds of $\ge 48 \times 48$ dp (recommended kitchen standard is $56$ dp).

---

## 5. Acceptance Criteria

1. **AC-1:** Remaining actively on culinary screens for 15 minutes prevents the smartphone screen from dimming or sleeping.
2. **AC-2:** Backgrounding the application immediately releases the wake lock to the host OS.
3. **AC-3:** Haptic tactile feedback executes without perceptible lag ($<10$ ms) across all supported iOS and Android devices.

---

## 6. Related Entities

* **All Application Screens:** [Screens/Readme.md](file:///F:/Идеи%20и%20MVP/V1%20MVP/Screens/Readme.md)
* **Technology Stack:** [Stack.md](file:///F:/Идеи%20и%20MVP/V1%20MVP/Develop/Stack.md)
* **Baker Persona in Kitchen Environment:** [customer-profile.md](file:///F:/Идеи%20и%20MVP/V1%20MVP/Marketing/Customer%20profile/customer-profile.md)
