import { setCachedBetaRecord, setCachedDeviceId } from '@/core/services/beta-access-service';
import dayjs from 'dayjs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useBetaAccessStore } from '../beta-access-store';

describe('useBetaAccessStore (Управление доступом к бета-тесту)', () => {
  beforeEach(() => {
    setCachedBetaRecord(null);
    setCachedDeviceId(null);
    vi.stubEnv('EXPO_PUBLIC_BETA_ACCESS_URL', '');
    useBetaAccessStore.setState({
      status: 'unactivated',
      isActivated: false,
      daysRemaining: 0,
      activatedKey: null,
      expiresAt: null,
      warningMessage: null,
      isLoading: false,
      errorMessage: null,
      isWarningDismissed: false,
    });
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('по умолчанию находится в неактивированном состоянии', () => {
    const state = useBetaAccessStore.getState();
    expect(state.status).toBe('unactivated');
    expect(state.isActivated).toBe(false);
  });

  it('успешно активирует доступ при вводе валидного ключа шефа', async () => {
    const res = await useBetaAccessStore.getState().activate('CHEF-2026-03');

    expect(res.success).toBe(true);
    const state = useBetaAccessStore.getState();
    expect(state.isActivated).toBe(true);
    expect(state.status).toBe('active');
    expect(state.activatedKey).toBe('CHEF-2026-03');
    expect(state.daysRemaining).toBe(35);
  });

  it('возвращает ошибку при неверном ключе и сохраняет статус unactivated', async () => {
    const res = await useBetaAccessStore.getState().activate('UNKNOWN-PASS');

    expect(res.success).toBe(false);
    expect(res.error).toBe('Неверный ключ доступа. Обратитесь к организатору тестирования.');
    const state = useBetaAccessStore.getState();
    expect(state.isActivated).toBe(false);
    expect(state.status).toBe('unactivated');
    expect(state.errorMessage).toBe(
      'Неверный ключ доступа. Обратитесь к организатору тестирования.',
    );
  });

  it('syncPulse обновляет статус стора в revoked, когда сервер отзывает ключ', async () => {
    const now = dayjs();
    setCachedBetaRecord({
      isActivated: true,
      activatedKey: 'CHEF-2026-05',
      deviceId: 'dev-5',
      activatedAt: now.toISOString(),
      expiresAt: now.add(30, 'day').toISOString(),
    });

    process.env.EXPO_PUBLIC_BETA_ACCESS_URL = 'https://example.test/api/beta/pulse';
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({ status: 'revoked' }),
      }),
    );

    const updated = await useBetaAccessStore.getState().syncPulse();
    expect(updated.status).toBe('revoked');
    expect(useBetaAccessStore.getState().status).toBe('revoked');
  });

  it('refreshStatus возвращает локальный статус мгновенно и запускает фоновый syncPulse', async () => {
    const now = dayjs();
    setCachedBetaRecord({
      isActivated: true,
      activatedKey: 'CHEF-2026-04',
      deviceId: 'dev-4',
      activatedAt: now.toISOString(),
      expiresAt: now.add(30, 'day').toISOString(),
    });

    const syncSpy = vi.spyOn(useBetaAccessStore.getState(), 'syncPulse');
    const localStatus = await useBetaAccessStore.getState().refreshStatus();

    expect(localStatus.status).toBe('active');
    expect(useBetaAccessStore.getState().status).toBe('active');
    expect(syncSpy).toHaveBeenCalledTimes(1);
  });

  it('dismissWarning скрывает предупреждающий баннер', () => {
    useBetaAccessStore.setState({ isWarningDismissed: false });
    useBetaAccessStore.getState().dismissWarning();
    expect(useBetaAccessStore.getState().isWarningDismissed).toBe(true);
  });

  it('syncPulse обновляет rewardTier и graceUnlocked в сторе', async () => {
    const now = dayjs();
    setCachedBetaRecord({
      isActivated: true,
      activatedKey: 'CHEF-2026-06',
      deviceId: 'dev-6',
      activatedAt: now.subtract(40, 'day').toISOString(),
      expiresAt: now.subtract(5, 'day').toISOString(),
    });

    process.env.EXPO_PUBLIC_BETA_ACCESS_URL = 'https://example.test/api/beta/pulse';
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({
          status: 'active',
          rewardTier: 'founding_chef_pro_3m',
          expiresAt: now.add(90, 'day').toISOString(),
          graceUnlocked: true,
        }),
      }),
    );

    const updated = await useBetaAccessStore.getState().syncPulse();
    expect(updated.status).toBe('active');
    expect(useBetaAccessStore.getState().rewardTier).toBe('founding_chef_pro_3m');
    expect(useBetaAccessStore.getState().graceUnlocked).toBe(true);
  });
});
