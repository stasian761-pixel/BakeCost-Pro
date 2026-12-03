import SettingsScreen from '@/../app/(tabs)/settings';
import * as settingsRepo from '@/core/repositories/settings-repository';
import { useBakerySettingsStore } from '@/core/store/settings-store';
import * as Haptics from 'expo-haptics';
import type React from 'react';
import { Alert } from 'react-native';
import ReactTestRenderer, { act } from 'react-test-renderer';
import { beforeEach, describe, expect, it, vi } from 'vitest';

function getNodeText(node: ReactTestRenderer.ReactTestInstance): string {
  const parts: string[] = [];
  for (const child of node.children) {
    if (typeof child === 'string' || typeof child === 'number') {
      parts.push(String(child));
    } else if (child && typeof child === 'object') {
      parts.push(getNodeText(child));
    }
  }
  return parts
    .join('')
    .replace(/\u00A0/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

describe('SettingsScreen Component', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    useBakerySettingsStore.setState({
      settings: {
        id: 'settings_default',
        userId: 'local_user',
        chefName: 'Шеф-кондитер',
        bakeryName: 'Моя Кондитерская',
        laborHourlyRateRub: 450,
        defaultTaxRatePercent: 4,
        kitchenOverheadPercent: 8,
        defaultMarginPercent: 50,
        defaultPackagingCostRub: 280,
        currency: 'RUB',
        enableKeepAwake: true,
        sbpPhone: null,
        sbpBankName: null,
        sbpRecipientName: null,
        bankAccount: null,
        bankBic: null,
        sbpPaymentUrl: null,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
      isLoading: false,
    });
  });

  it('рендерит разделы настроек без упоминания названий баз данных', async () => {
    let renderer!: ReactTestRenderer.ReactTestRenderer;

    await act(async () => {
      renderer = ReactTestRenderer.create(<SettingsScreen />);
    });

    const root = renderer.root;
    const allTextNodes = root.findAll((node) => typeof node.props.children === 'string');
    const textValues = allTextNodes.map((n) => n.props.children as string);

    // Заголовки и названия параметров
    expect(textValues).toContain('Настройки');
    expect(textValues).toContain('Финансы');
    expect(textValues).toContain('Стоимость часа');
    expect(textValues).toContain('100% Офлайн');

    // Проверяем, что нет технических названий СУБД для пользователя
    expect(textValues.some((t) => t.includes('SQLite'))).toBe(false);
  });

  it('отображает модальное окно с нейтральным кулинарным описанием', async () => {
    let renderer!: ReactTestRenderer.ReactTestRenderer;

    await act(async () => {
      renderer = ReactTestRenderer.create(<SettingsScreen />);
    });

    const pressable = renderer.root.find(
      (node) =>
        (node.type as unknown) === 'Pressable' &&
        typeof node.props.accessibilityLabel === 'string' &&
        node.props.accessibilityLabel.includes('Стоимость часа'),
    );

    await act(async () => {
      pressable.props.onPress();
    });

    const allText = renderer.root
      .findAll((node) => (node.type as unknown) === 'Text')
      .map((node) => {
        const c = node.props.children;
        if (Array.isArray(c)) {
          return c.filter((x) => typeof x === 'string').join(' ');
        }
        return typeof c === 'string' ? c : '';
      })
      .filter(Boolean);

    expect(allText).toContain('Стоимость часа работы');
    expect(allText).toContain('Базовые параметры расчета себестоимости');
    expect(allText.some((t) => t.includes('bakery_settings'))).toBe(false);
  });

  it('сохраняет все 4 финансовые настройки, показывает toast и вызывает Haptics.Success без #000000', async () => {
    vi.useFakeTimers();
    try {
      const currentSettings = useBakerySettingsStore.getState().settings;
      if (!currentSettings) {
        throw new Error('Ожидались инициализированные настройки');
      }
      const updateSpy = vi
        .spyOn(settingsRepo, 'updateBakerySettings')
        .mockResolvedValue(currentSettings);

      let renderer!: ReactTestRenderer.ReactTestRenderer;
      await act(async () => {
        renderer = ReactTestRenderer.create(<SettingsScreen />);
      });

      const root = renderer.root;
      expect(JSON.stringify(renderer.toJSON())).not.toContain('#000000');

      const cases: {
        rowPrefix: string;
        presetLabel: string;
        expectedPatch: Record<string, number>;
      }[] = [
        {
          rowPrefix: 'Стоимость часа',
          presetLabel: '500 ₽',
          expectedPatch: { laborHourlyRateRub: 500 },
        },
        {
          rowPrefix: 'Налог НПД',
          presetLabel: '6% (Юрлица)',
          expectedPatch: { defaultTaxRatePercent: 6 },
        },
        {
          rowPrefix: 'Накладные расходы',
          presetLabel: '10%',
          expectedPatch: { kitchenOverheadPercent: 10 },
        },
        {
          rowPrefix: 'Пакеты упаковки',
          presetLabel: '450 ₽',
          expectedPatch: { defaultPackagingCostRub: 450 },
        },
      ];

      for (const testCase of cases) {
        const row = root.find(
          (node) =>
            (node.type as unknown) === 'Pressable' &&
            typeof node.props.accessibilityLabel === 'string' &&
            node.props.accessibilityLabel.includes(testCase.rowPrefix),
        );
        await act(async () => {
          row.props.onPress();
        });

        const presetBtn = root.findAll(
          (node) =>
            (node.type as unknown) === 'Pressable' && getNodeText(node) === testCase.presetLabel,
        )[0];
        expect(presetBtn).toBeDefined();
        await act(async () => {
          presetBtn.props.onPress();
        });

        const saveBtn = root.findByProps({ accessibilityLabel: 'Сохранить' });
        await act(async () => {
          await saveBtn.props.onPress();
        });

        expect(updateSpy).toHaveBeenCalledWith(testCase.expectedPatch);
        expect(Haptics.notificationAsync).toHaveBeenCalledWith(
          Haptics.NotificationFeedbackType.Success,
        );
      }

      // Проверяем toast и закрытие по кнопке
      expect(root.findByProps({ testID: 'settings-success-toast' })).toBeDefined();
      const dismissBtn = root.findByProps({ accessibilityLabel: 'Закрыть уведомление' });
      await act(async () => {
        dismissBtn.props.onPress();
      });
      expect(root.findAllByProps({ testID: 'settings-success-toast' })).toHaveLength(0);
    } finally {
      vi.useRealTimers();
    }
  });

  it('показывает Alert при некорректном числе или ошибке сохранения настройки', async () => {
    const alertSpy = vi.spyOn(Alert, 'alert').mockImplementation(() => {});
    const updateSpy = vi
      .spyOn(settingsRepo, 'updateBakerySettings')
      .mockRejectedValue(new Error('Write blocked'));

    let renderer!: ReactTestRenderer.ReactTestRenderer;
    await act(async () => {
      renderer = ReactTestRenderer.create(<SettingsScreen />);
    });

    const root = renderer.root;
    const row = root.find(
      (node) =>
        (node.type as unknown) === 'Pressable' &&
        typeof node.props.accessibilityLabel === 'string' &&
        node.props.accessibilityLabel.includes('Стоимость часа'),
    );
    await act(async () => {
      row.props.onPress();
    });

    const input = root.findByType('TextInput' as unknown as React.ComponentType);
    await act(async () => {
      input.props.onChangeText('-15');
    });

    const saveBtn = root.findByProps({ accessibilityLabel: 'Сохранить' });
    await act(async () => {
      await saveBtn.props.onPress();
    });

    expect(alertSpy).toHaveBeenCalledWith(
      'Ошибка ввода',
      'Пожалуйста, введите положительное число.',
    );
    expect(updateSpy).not.toHaveBeenCalled();

    // Валидное число, но ошибка репозитория -> Alert('Ошибка сохранения', ...)
    await act(async () => {
      input.props.onChangeText('520');
    });
    await act(async () => {
      await saveBtn.props.onPress();
    });

    expect(alertSpy).toHaveBeenCalledWith('Ошибка сохранения', 'Write blocked');
  });

  it('отображает секцию реквизитов СБП (VF-010) и сохраняет номер телефона мастера', async () => {
    const currentSettings = useBakerySettingsStore.getState().settings;
    if (!currentSettings) throw new Error('Ожидались настройки');
    const updateSpy = vi
      .spyOn(settingsRepo, 'updateBakerySettings')
      .mockResolvedValue({ ...currentSettings, sbpPhone: '+79165554433' });

    let renderer!: ReactTestRenderer.ReactTestRenderer;
    await act(async () => {
      renderer = ReactTestRenderer.create(<SettingsScreen />);
    });

    const root = renderer.root;
    const sbpPhoneRow = root.find(
      (node) =>
        (node.type as unknown) === 'Pressable' &&
        typeof node.props.accessibilityLabel === 'string' &&
        node.props.accessibilityLabel.includes('Телефон для СБП'),
    );
    expect(sbpPhoneRow).toBeDefined();

    await act(async () => {
      sbpPhoneRow.props.onPress();
    });

    const input = root.findByType('TextInput' as unknown as React.ComponentType);
    await act(async () => {
      input.props.onChangeText('+79165554433');
    });

    const saveBtn = root.findByProps({ accessibilityLabel: 'Сохранить' });
    await act(async () => {
      await saveBtn.props.onPress();
    });

    expect(updateSpy).toHaveBeenCalledWith({ sbpPhone: '+79165554433' });
  });

  it('отображает и позволяет редактировать название кондитерской (Брендинг)', async () => {
    const currentSettings = useBakerySettingsStore.getState().settings;
    if (!currentSettings) throw new Error('Ожидались настройки');
    const updateSpy = vi
      .spyOn(settingsRepo, 'updateBakerySettings')
      .mockResolvedValue({ ...currentSettings, bakeryName: 'Кондитерская Анны' });

    let renderer!: ReactTestRenderer.ReactTestRenderer;
    await act(async () => {
      renderer = ReactTestRenderer.create(<SettingsScreen />);
    });

    const root = renderer.root;
    const bakeryRow = root.find(
      (node) =>
        (node.type as unknown) === 'Pressable' &&
        typeof node.props.accessibilityLabel === 'string' &&
        node.props.accessibilityLabel.includes('Название кондитерской'),
    );
    expect(bakeryRow).toBeDefined();

    await act(async () => {
      bakeryRow.props.onPress();
    });

    const input = root.findByType('TextInput' as unknown as React.ComponentType);
    await act(async () => {
      input.props.onChangeText('Кондитерская Анны');
    });

    const saveBtn = root.findByProps({ accessibilityLabel: 'Сохранить' });
    await act(async () => {
      await saveBtn.props.onPress();
    });

    expect(updateSpy).toHaveBeenCalledWith({ bakeryName: 'Кондитерская Анны' });
  });

  it('переключает режим кухни (Kitchen Guard: не гасить экран) и сохраняет в БД', async () => {
    const current = useBakerySettingsStore.getState().settings;
    if (!current) {
      throw new Error('Настройки должны быть загружены');
    }
    const updateSpy = vi
      .spyOn(settingsRepo, 'updateBakerySettings')
      .mockResolvedValue({ ...current, enableKeepAwake: false });

    let renderer!: ReactTestRenderer.ReactTestRenderer;
    await act(async () => {
      renderer = ReactTestRenderer.create(<SettingsScreen />);
    });

    const root = renderer.root;
    const keepAwakeRow = root.findByProps({ testID: 'settings-row-keep-awake' });
    expect(keepAwakeRow).toBeDefined();

    await act(async () => {
      await keepAwakeRow.props.onPress();
    });

    expect(updateSpy).toHaveBeenCalledWith({ enableKeepAwake: false });
    expect(useBakerySettingsStore.getState().settings?.enableKeepAwake).toBe(false);
  });

  it('позволяет выбрать мужской голос ассистента в Настройках и проигрывает пример', async () => {
    const Speech = await import('expo-speech');

    let renderer!: ReactTestRenderer.ReactTestRenderer;
    await act(async () => {
      renderer = ReactTestRenderer.create(<SettingsScreen />);
    });

    const voiceRow = renderer.root.findByProps({ testID: 'settings-row-voice-gender' });
    await act(async () => {
      voiceRow.props.onPress();
    });

    const maleOption = renderer.root.findByProps({ testID: 'voice-option-male' });
    expect(maleOption.props.className).toContain('min-h-[56px]');

    await act(async () => {
      await maleOption.props.onPress();
    });

    const updatedVoiceRow = renderer.root.findByProps({ testID: 'settings-row-voice-gender' });
    expect(updatedVoiceRow.props.value).toBe('Мужской (Дмитрий)');
    expect(Speech.speak).toHaveBeenCalled();
  });
});
