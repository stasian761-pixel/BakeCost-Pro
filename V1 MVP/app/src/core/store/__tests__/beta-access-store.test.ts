import { setCachedBetaRecord } from '@/core/services/beta-access-service';
import dayjs from 'dayjs';
import { beforeEach, describe, expect, it } from 'vitest';
import { useBetaAccessStore } from '../beta-access-store';

describe('useBetaAccessStore (Управление доступом к бета-тесту)', () => {
  beforeEach(() => {
    setCachedBetaRecord(null);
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

  it('dismissWarning скрывает предупреждающий баннер', () => {
    useBetaAccessStore.setState({ isWarningDismissed: false });
    useBetaAccessStore.getState().dismissWarning();
    expect(useBetaAccessStore.getState().isWarningDismissed).toBe(true);
  });
});
