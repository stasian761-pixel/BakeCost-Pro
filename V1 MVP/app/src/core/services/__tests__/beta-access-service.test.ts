import dayjs from 'dayjs';
import { beforeEach, describe, expect, it } from 'vitest';
import {
  BETA_EXPIRATION_DAYS,
  BETA_EXPIRATION_MESSAGE,
  activateChefKey,
  getBetaAccessStatus,
  setCachedBetaRecord,
  validateChefKey,
} from '../beta-access-service';

describe('BetaAccessService (Закрытый бета-тест: Chef Key и тайм-лимит 35 дней)', () => {
  beforeEach(() => {
    setCachedBetaRecord(null);
  });

  it('validateChefKey валидирует персональные ключи 15 шефов и мастер-ключ, игнорируя регистр и пробелы', () => {
    expect(validateChefKey('CHEF-2026-01')).toBe(true);
    expect(validateChefKey('chef-2026-01')).toBe(true);
    expect(validateChefKey('  CHEF-2026-15  ')).toBe(true);
    expect(validateChefKey('BAKE-CHEF-PRO')).toBe(true);

    expect(validateChefKey('INVALID-KEY')).toBe(false);
    expect(validateChefKey('')).toBe(false);
    expect(validateChefKey('CHEF-2026-16')).toBe(false); // Только 15 шефов
  });

  it('activateChefKey выбрасывает ошибку при неверном ключе', async () => {
    await expect(activateChefKey('WRONG_KEY')).rejects.toThrow(
      'Неверный ключ доступа. Обратитесь к организатору тестирования.',
    );
  });

  it('activateChefKey активирует доступ на 35 дней вперед', async () => {
    const record = await activateChefKey('chef-2026-05');

    expect(record.isActivated).toBe(true);
    expect(record.activatedKey).toBe('CHEF-2026-05');

    const activatedAt = dayjs(record.activatedAt);
    const expiresAt = dayjs(record.expiresAt);
    expect(expiresAt.diff(activatedAt, 'day')).toBe(BETA_EXPIRATION_DAYS);
  });

  it('getBetaAccessStatus возвращает статус unactivated до активации', async () => {
    setCachedBetaRecord(null);
    const status = await getBetaAccessStatus();

    expect(status.status).toBe('unactivated');
    expect(status.isActivated).toBe(false);
    expect(status.daysRemaining).toBe(0);
    expect(status.warningMessage).toBeNull();
  });

  it('getBetaAccessStatus возвращает active и null warningMessage при остатке более 5 дней', async () => {
    const now = dayjs();
    setCachedBetaRecord({
      isActivated: true,
      activatedKey: 'CHEF-2026-01',
      activatedAt: now.toISOString(),
      expiresAt: now.add(20, 'day').toISOString(), // Осталось 20 дней
    });

    const status = await getBetaAccessStatus();
    expect(status.status).toBe('active');
    expect(status.isActivated).toBe(true);
    expect(status.daysRemaining).toBe(20);
    expect(status.warningMessage).toBeNull();
  });

  it('getBetaAccessStatus возвращает warning за 5 дней до окончания тайм-лимита с сообщением', async () => {
    const now = dayjs();
    setCachedBetaRecord({
      isActivated: true,
      activatedKey: 'CHEF-2026-01',
      activatedAt: now.subtract(31, 'day').toISOString(),
      expiresAt: now.add(4, 'day').toISOString(), // Осталось 4 дня (<= 5 дней)
    });

    const status = await getBetaAccessStatus();
    expect(status.status).toBe('warning');
    expect(status.daysRemaining).toBe(4);
    expect(status.warningMessage).toBe(BETA_EXPIRATION_MESSAGE);
  });

  it('getBetaAccessStatus возвращает expired после истечения 35 дней с блокирующим сообщением', async () => {
    const now = dayjs();
    setCachedBetaRecord({
      isActivated: true,
      activatedKey: 'CHEF-2026-01',
      activatedAt: now.subtract(36, 'day').toISOString(),
      expiresAt: now.subtract(1, 'day').toISOString(), // Истек вчера
    });

    const status = await getBetaAccessStatus();
    expect(status.status).toBe('expired');
    expect(status.daysRemaining).toBe(0);
    expect(status.warningMessage).toBe(BETA_EXPIRATION_MESSAGE);
  });
});
