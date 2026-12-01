import { KitchenHaptics } from '@/core/services/kitchen-haptics';
import * as Haptics from 'expo-haptics';
import { beforeEach, describe, expect, it, vi } from 'vitest';

describe('KitchenHaptics (VF-012: Heavy Haptics для кухни)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('вызывает medium impact при tap', async () => {
    await KitchenHaptics.tap();
    expect(Haptics.impactAsync).toHaveBeenCalledWith(Haptics.ImpactFeedbackStyle.Medium);
  });

  it('вызывает heavy impact при heavyTap', async () => {
    await KitchenHaptics.heavyTap();
    expect(Haptics.impactAsync).toHaveBeenCalledWith(Haptics.ImpactFeedbackStyle.Heavy);
  });

  it('вызывает light impact при lightTap', async () => {
    await KitchenHaptics.lightTap();
    expect(Haptics.impactAsync).toHaveBeenCalledWith(Haptics.ImpactFeedbackStyle.Light);
  });

  it('вызывает success notification при success', async () => {
    await KitchenHaptics.success();
    expect(Haptics.notificationAsync).toHaveBeenCalledWith(
      Haptics.NotificationFeedbackType.Success,
    );
  });

  it('вызывает warning notification при warning', async () => {
    await KitchenHaptics.warning();
    expect(Haptics.notificationAsync).toHaveBeenCalledWith(
      Haptics.NotificationFeedbackType.Warning,
    );
  });

  it('вызывает selectionAsync при sliderTick', async () => {
    await KitchenHaptics.sliderTick();
    expect(Haptics.selectionAsync).toHaveBeenCalled();
  });

  it('безопасно подавляет ошибки на устройствах без вибромотора', async () => {
    vi.spyOn(Haptics, 'impactAsync').mockRejectedValue(new Error('Vibrator unavailable'));
    await expect(KitchenHaptics.tap()).resolves.toBeUndefined();
  });
});
