import { updateBakerySettings } from '@/core/repositories/settings-repository';
import { speakKitchenReply } from '@/core/services/kitchen-voice-service';
import {
  type VoiceGender,
  getCachedVoiceGender,
  getVoiceDisplayName,
  loadVoiceGender,
  saveVoiceGender,
} from '@/core/services/voice-settings-storage';
import {
  selectBakeryName,
  selectBankAccount,
  selectChefName,
  selectDefaultPackagingCost,
  selectDefaultTaxRatePercent,
  selectEnableKeepAwake,
  selectHourlyRate,
  selectKitchenOverheadPercent,
  selectSbpBankName,
  selectSbpPhone,
  selectSbpRecipientName,
  useBakerySettingsStore,
} from '@/core/store/settings-store';
import { KitchenButton, KitchenScreen } from '@/ui';
import { NBSP, withNonBreakingRuble } from '@/utils/currency';
import * as Haptics from 'expo-haptics';
import {
  Calculator,
  Check,
  ChevronRight,
  CircleDollarSign,
  Cloud,
  CreditCard,
  Download,
  Mic,
  Package,
  Pencil,
  Phone,
  QrCode,
  Store,
  Sun,
  Users,
  X,
} from 'lucide-react-native';
import type React from 'react';
import { useEffect, useMemo, useState } from 'react';
import { Alert, Modal, Platform, Pressable, ScrollView, Text, TextInput, View } from 'react-native';

interface SettingsRowProps {
  icon: React.ReactNode;
  name: string;
  value?: string;
  onPress?: () => void;
  isLast?: boolean;
  testID?: string;
}

function SettingsRow({ icon, name, value, onPress, isLast = false, testID }: SettingsRowProps) {
  return (
    <Pressable
      testID={testID}
      onPress={onPress}
      className={`flex-row items-center p-3.5 ${
        !isLast ? 'border-b border-[rgba(88,80,72,0.08)]' : ''
      } active:bg-black/5`}
      accessibilityRole="button"
      accessibilityLabel={`${name}, ${value ?? ''}`}
    >
      <View className="mr-3">{icon}</View>
      <Text className="flex-1 text-sm font-semibold text-[#34302B]">{name}</Text>
      {value && <Text className="text-xs text-[#7F776E] font-medium mr-2">{value}</Text>}
      <ChevronRight size={16} color="#7F776E" />
    </Pressable>
  );
}

type EditModalType =
  | 'chefName'
  | 'bakeryName'
  | 'hourlyRate'
  | 'taxRate'
  | 'overhead'
  | 'packaging'
  | 'sbpPhone'
  | 'sbpBankName'
  | 'sbpRecipientName'
  | 'bankAccount'
  | 'voiceGender'
  | null;

export default function SettingsScreen() {
  const chefName = useBakerySettingsStore(selectChefName);
  const hourlyRate = useBakerySettingsStore(selectHourlyRate);
  const taxRate = useBakerySettingsStore(selectDefaultTaxRatePercent);
  const overhead = useBakerySettingsStore(selectKitchenOverheadPercent);
  const packagingCost = useBakerySettingsStore(selectDefaultPackagingCost);
  const bakeryName = useBakerySettingsStore(selectBakeryName);
  const sbpPhone = useBakerySettingsStore(selectSbpPhone);
  const sbpBankName = useBakerySettingsStore(selectSbpBankName);
  const sbpRecipientName = useBakerySettingsStore(selectSbpRecipientName);
  const bankAccount = useBakerySettingsStore(selectBankAccount);
  const enableKeepAwake = useBakerySettingsStore(selectEnableKeepAwake);

  const [activeModal, setActiveModal] = useState<EditModalType>(null);
  const [inputValue, setInputValue] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [isSaved, setIsSaved] = useState(false);
  const [successToast, setSuccessToast] = useState<string | null>(null);
  const [voiceGender, setVoiceGender] = useState<VoiceGender>(() => getCachedVoiceGender());

  useEffect(() => {
    void loadVoiceGender().then(setVoiceGender);
  }, []);

  const monogram = useMemo(() => {
    const parts = chefName.trim().split(/\s+/).filter(Boolean);
    if (parts.length === 0) return 'К';
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0][0] + parts[1][0]).toUpperCase();
  }, [chefName]);

  const showToast = (message: string) => {
    setSuccessToast(message);
    setTimeout(() => {
      setSuccessToast(null);
    }, 3500);
  };

  const openModal = (type: EditModalType) => {
    setActiveModal(type);
    if (type === 'chefName') setInputValue(chefName);
    else if (type === 'bakeryName') setInputValue(bakeryName);
    else if (type === 'hourlyRate') setInputValue(String(hourlyRate));
    else if (type === 'taxRate') setInputValue(String(taxRate));
    else if (type === 'overhead') setInputValue(String(overhead));
    else if (type === 'packaging') setInputValue(String(packagingCost));
    else if (type === 'sbpPhone') setInputValue(sbpPhone);
    else if (type === 'sbpBankName') setInputValue(sbpBankName);
    else if (type === 'sbpRecipientName') setInputValue(sbpRecipientName);
    else if (type === 'bankAccount') setInputValue(bankAccount);
  };

  const closeModal = () => {
    setActiveModal(null);
    setInputValue('');
    setIsSaved(false);
  };

  const handleToggleKeepAwake = async () => {
    const nextValue = !enableKeepAwake;
    try {
      if (Platform.OS !== 'web') {
        await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      }
      useBakerySettingsStore.getState().updateSettings({ enableKeepAwake: nextValue });
      await updateBakerySettings({ enableKeepAwake: nextValue });
      showToast(
        nextValue
          ? 'Kitchen Guard: Экран не будет гаснуть при расчётах'
          : 'Kitchen Guard: Экран засыпает в обычном режиме',
      );
    } catch (e) {
      console.warn('[SettingsScreen] Ошибка сохранения enableKeepAwake:', e);
    }
  };

  const handleSelectVoiceGender = async (gender: VoiceGender) => {
    try {
      if (Platform.OS !== 'web') {
        await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      }
      const saved = await saveVoiceGender(gender);
      setVoiceGender(saved);
      closeModal();
      showToast(`Голос ассистента: ${getVoiceDisplayName(saved)}`);
      const sampleText =
        saved === 'male'
          ? 'Привет! Это мужской голос Дмитрий, готов помочь на кухне'
          : 'Привет! Это женский голос Алёна, готова помочь на кухне';
      void speakKitchenReply(sampleText, saved);
    } catch (e) {
      console.warn('[SettingsScreen] Ошибка сохранения голоса:', e);
    }
  };

  const handleSave = async () => {
    setIsSaving(true);
    try {
      if (activeModal === 'chefName') {
        const trimmed = inputValue.trim();
        if (!trimmed) {
          Alert.alert('Ошибка ввода', 'Пожалуйста, укажите ваше имя.');
          setIsSaving(false);
          return;
        }
        await updateBakerySettings({ chefName: trimmed });
        showToast(`Имя шефа сохранено: ${trimmed}`);
      } else if (activeModal === 'bakeryName') {
        const trimmed = inputValue.trim();
        if (!trimmed) {
          Alert.alert('Ошибка ввода', 'Пожалуйста, укажите название кондитерской.');
          setIsSaving(false);
          return;
        }
        await updateBakerySettings({ bakeryName: trimmed });
        showToast(`Название кондитерской сохранено: ${trimmed}`);
      } else if (
        activeModal === 'hourlyRate' ||
        activeModal === 'taxRate' ||
        activeModal === 'overhead' ||
        activeModal === 'packaging'
      ) {
        const num = Number.parseFloat(inputValue.replace(',', '.'));
        if (Number.isNaN(num) || num < 0) {
          Alert.alert('Ошибка ввода', 'Пожалуйста, введите положительное число.');
          setIsSaving(false);
          return;
        }

        if (activeModal === 'hourlyRate') {
          await updateBakerySettings({ laborHourlyRateRub: num });
          showToast(`Стоимость часа сохранена: ${num}${NBSP}₽/ч`);
        } else if (activeModal === 'taxRate') {
          await updateBakerySettings({ defaultTaxRatePercent: num });
          showToast(`Ставка налога сохранена: ${num}%`);
        } else if (activeModal === 'overhead') {
          await updateBakerySettings({ kitchenOverheadPercent: num });
          showToast(`Накладные расходы сохранены: ${num}%`);
        } else if (activeModal === 'packaging') {
          await updateBakerySettings({ defaultPackagingCostRub: num });
          showToast(`Стоимость упаковки сохранена: ${num}${NBSP}₽`);
        }
      } else if (activeModal === 'sbpPhone') {
        const trimmed = inputValue.trim();
        await updateBakerySettings({ sbpPhone: trimmed || null });
        showToast(trimmed ? `Телефон СБП сохранен: ${trimmed}` : 'Телефон СБП удален');
      } else if (activeModal === 'sbpBankName') {
        const trimmed = inputValue.trim();
        await updateBakerySettings({ sbpBankName: trimmed || null });
        showToast(trimmed ? `Банк СБП сохранен: ${trimmed}` : 'Банк СБП удален');
      } else if (activeModal === 'sbpRecipientName') {
        const trimmed = inputValue.trim();
        await updateBakerySettings({ sbpRecipientName: trimmed || null });
        showToast(trimmed ? `Получатель СБП сохранен: ${trimmed}` : 'Получатель СБП удален');
      } else if (activeModal === 'bankAccount') {
        const trimmed = inputValue.trim();
        await updateBakerySettings({ bankAccount: trimmed || null });
        showToast(trimmed ? 'Расчетный счет сохранен' : 'Расчетный счет удален');
      }

      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      closeModal();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Неизвестная ошибка';
      Alert.alert('Ошибка сохранения', msg);
    } finally {
      setIsSaving(false);
    }
  };

  const handleInfo = (title: string, msg: string) => {
    Alert.alert(title, msg);
  };

  return (
    <KitchenScreen>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 96 }}
      >
        {/* App Header */}
        <View className="pt-2 pb-3">
          <Text className="text-xs font-semibold text-[#4E8657]">Кондитерская</Text>
          <Text className="font-display text-2xl font-semibold text-[#34302B]">Настройки</Text>
        </View>

        {/* Success Banner */}
        {successToast && (
          <View
            testID="settings-success-toast"
            className="mb-4 px-3.5 py-2.5 rounded-2xl bg-[#EAF5EC] border border-[#4E8657]/30 flex-row items-center gap-2.5 shadow-sm"
          >
            <View className="w-6 h-6 rounded-full bg-[#4E8657] items-center justify-center">
              <Check size={14} color="#FFFFFF" strokeWidth={2.5} />
            </View>
            <Text className="text-xs font-semibold text-[#2A5932] font-sans flex-1">
              {successToast}
            </Text>
            <Pressable
              onPress={() => setSuccessToast(null)}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel="Закрыть уведомление"
              className="w-6 h-6 items-center justify-center rounded-full active:bg-[#4E8657]/15"
            >
              <X size={14} color="#2A5932" />
            </Pressable>
          </View>
        )}

        {/* Profile Card */}
        <Pressable
          testID="settings-profile-card"
          onPress={() => openModal('chefName')}
          accessibilityRole="button"
          accessibilityLabel={`Профиль шефа: ${chefName}, нажать для редактирования`}
          className="rounded-xl border border-[rgba(88,80,72,0.12)] bg-white/75 p-4 flex-row items-center shadow-sm active:bg-black/5"
        >
          <View className="w-12 h-12 rounded-full bg-[#E8CBB5] items-center justify-center mr-3">
            <Text className="font-display text-lg font-bold text-[#C4552D]">{monogram}</Text>
          </View>
          <View className="flex-1">
            <View className="flex-row items-center gap-1.5">
              <Text className="font-display font-semibold text-base text-[#34302B]">
                {chefName}
              </Text>
              <Pencil size={13} color="#C4552D" />
            </View>
            <Text className="text-xs text-[#7F776E] mt-0.5">{bakeryName} · Free</Text>
          </View>
          <Pressable
            onPress={(e) => {
              e.stopPropagation();
              handleInfo('BakeCost PRO', 'Тариф Лайт PRO: 290 ₽/мес');
            }}
            className="px-3 py-1.5 rounded-lg bg-[#E8CBB5] active:scale-95"
          >
            <Text className="text-xs font-bold text-[#6E331A]">PRO</Text>
          </Pressable>
        </Pressable>

        {/* Finance Group */}
        <View className="mt-5">
          <Text className="font-display text-sm font-semibold text-[#34302B] mb-2 px-1">
            Финансы
          </Text>
          <View className="rounded-xl border border-[rgba(88,80,72,0.12)] bg-white/75 shadow-sm overflow-hidden">
            <SettingsRow
              icon={<CircleDollarSign size={20} color="#C4552D" />}
              name="Стоимость часа"
              value={withNonBreakingRuble(`${hourlyRate} ₽`)}
              onPress={() => openModal('hourlyRate')}
            />
            <SettingsRow
              icon={<CreditCard size={20} color="#C4552D" />}
              name="Налог НПД"
              value={`${taxRate}%`}
              onPress={() => openModal('taxRate')}
            />
            <SettingsRow
              icon={<Calculator size={20} color="#C4552D" />}
              name="Накладные расходы"
              value={`${overhead}%`}
              isLast
              onPress={() => openModal('overhead')}
            />
          </View>
        </View>

        {/* Production Group */}
        <View className="mt-5">
          <Text className="font-display text-sm font-semibold text-[#34302B] mb-2 px-1">
            Производство
          </Text>
          <View className="rounded-xl border border-[rgba(88,80,72,0.12)] bg-white/75 shadow-sm overflow-hidden">
            <SettingsRow
              icon={<Package size={20} color="#C4552D" />}
              name="Пакеты упаковки"
              value={withNonBreakingRuble(`${packagingCost} ₽`)}
              onPress={() => openModal('packaging')}
            />
            <SettingsRow
              testID="settings-row-keep-awake"
              icon={<Sun size={20} color="#C4552D" />}
              name="Не гасить экран (Kitchen Guard)"
              value={enableKeepAwake ? 'Включен' : 'Выключен'}
              onPress={() => void handleToggleKeepAwake()}
            />
            <SettingsRow
              testID="settings-row-voice-gender"
              icon={<Mic size={20} color="#C4552D" />}
              name="Голос помощника"
              value={getVoiceDisplayName(voiceGender)}
              isLast
              onPress={() => openModal('voiceGender')}
            />
          </View>
        </View>

        {/* Branding & Profile Group */}
        <View className="mt-3">
          <Text className="font-display text-sm font-semibold text-[#34302B] mb-2 px-1">
            Брендинг и профиль
          </Text>
          <View className="rounded-xl border border-[rgba(88,80,72,0.12)] bg-white/75 shadow-sm overflow-hidden">
            <SettingsRow
              icon={<Users size={20} color="#C4552D" />}
              name="Имя и фамилия шефа"
              value={chefName}
              onPress={() => openModal('chefName')}
            />
            <SettingsRow
              icon={<Store size={20} color="#C4552D" />}
              name="Название кондитерской"
              value={bakeryName}
              isLast
              onPress={() => openModal('bakeryName')}
            />
          </View>
        </View>

        {/* SBP Payment Group */}
        <View className="mt-5">
          <Text className="font-display text-sm font-semibold text-[#34302B] mb-2 px-1">
            Реквизиты СБП и задатка
          </Text>
          <View className="rounded-xl border border-[rgba(88,80,72,0.12)] bg-white/75 shadow-sm overflow-hidden">
            <SettingsRow
              icon={<Phone size={20} color="#D97706" />}
              name="Телефон для СБП"
              value={sbpPhone || 'Не указан'}
              onPress={() => openModal('sbpPhone')}
            />
            <SettingsRow
              icon={<CreditCard size={20} color="#D97706" />}
              name="Банк получателя"
              value={sbpBankName || 'Т-Банк / Сбербанк'}
              onPress={() => openModal('sbpBankName')}
            />
            <SettingsRow
              icon={<Users size={20} color="#D97706" />}
              name="Имя получателя"
              value={sbpRecipientName || 'Кондитерская'}
              onPress={() => openModal('sbpRecipientName')}
            />
            <SettingsRow
              icon={<QrCode size={20} color="#D97706" />}
              name="Расчетный счет (ИП / ГОСТ)"
              value={bankAccount ? `${bankAccount.slice(0, 5)}...` : 'Не указан'}
              isLast
              onPress={() => openModal('bankAccount')}
            />
          </View>
        </View>

        {/* Data Group */}
        <View className="mt-5">
          <Text className="font-display text-sm font-semibold text-[#34302B] mb-2 px-1">
            Данные
          </Text>
          <View className="rounded-xl border border-[rgba(88,80,72,0.12)] bg-white/75 shadow-sm overflow-hidden">
            <SettingsRow
              icon={<Cloud size={20} color="#4E8657" />}
              name="Резервное копирование"
              value="100% Офлайн"
              onPress={() =>
                handleInfo(
                  'Резервное копирование',
                  'Все ваши расчеты, рецепты и сметы хранятся локально на вашем устройстве в изолированной песочнице. Сервер не требуется.',
                )
              }
            />
            <SettingsRow
              icon={<Download size={20} color="#4E8657" />}
              name="Экспорт в Excel"
              onPress={() => handleInfo('Экспорт', 'Экспорт каталога и смет')}
            />
            <SettingsRow
              icon={<Users size={20} color="#4E8657" />}
              name="Мои клиенты"
              isLast
              onPress={() => handleInfo('Мои клиенты', 'В базе сохраняются постоянные клиенты')}
            />
          </View>
        </View>
      </ScrollView>

      {/* Модальное окно редактирования параметра */}
      <Modal
        visible={activeModal !== null}
        transparent
        animationType="fade"
        onRequestClose={closeModal}
      >
        <Pressable
          className="flex-1 bg-black/40 justify-center items-center p-4"
          onPress={closeModal}
        >
          <Pressable
            className="w-full max-w-sm rounded-2xl bg-[#FAF7F2] p-5 shadow-xl border border-[rgba(88,80,72,0.15)]"
            onPress={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <View className="flex-row items-center justify-between pb-3 border-b border-[rgba(88,80,72,0.1)]">
              <View className="flex-1 mr-2">
                <Text className="font-display text-base font-bold text-[#34302B]">
                  {activeModal === 'chefName' && 'Имя шефа-кондитера'}
                  {activeModal === 'bakeryName' && 'Название кондитерской'}
                  {activeModal === 'hourlyRate' && 'Стоимость часа работы'}
                  {activeModal === 'taxRate' && 'Ставка налога НПД'}
                  {activeModal === 'overhead' && 'Накладные расходы цеха'}
                  {activeModal === 'packaging' && 'Пакет упаковки'}
                  {activeModal === 'sbpPhone' && 'Номер телефона СБП'}
                  {activeModal === 'sbpBankName' && 'Банк получателя СБП'}
                  {activeModal === 'sbpRecipientName' && 'ФИО получателя СБП'}
                  {activeModal === 'bankAccount' && 'Расчетный счет (ИП)'}
                  {activeModal === 'voiceGender' && 'Голос ассистента'}
                </Text>
                <Text className="text-xs text-[#7F776E] mt-0.5">
                  {activeModal === 'chefName'
                    ? 'Отображается в профиле и приветствии на главном экране'
                    : activeModal === 'bakeryName'
                      ? 'Отображается в шапке смет и счетах клиентов'
                      : activeModal === 'voiceGender'
                        ? 'Выберите женский или мужской голос для ответов на кухне'
                        : 'Базовые параметры расчета себестоимости'}
                </Text>
              </View>
              <Pressable
                onPress={closeModal}
                hitSlop={10}
                accessibilityRole="button"
                accessibilityLabel="Закрыть окно редактирования"
                className="w-8 h-8 rounded-full bg-black/5 items-center justify-center active:scale-95"
              >
                <X size={18} color="#7F776E" />
              </Pressable>
            </View>

            {activeModal === 'voiceGender' ? (
              <View className="my-4 gap-3">
                <Pressable
                  testID="voice-option-female"
                  onPress={() => void handleSelectVoiceGender('female')}
                  accessibilityRole="button"
                  accessibilityLabel="Выбрать женский голос Алёна"
                  className={`min-h-[56px] rounded-2xl border p-3.5 flex-row items-center justify-between active:scale-[0.98] ${
                    voiceGender === 'female'
                      ? 'bg-[#FFF5EC] border-[#C4552D]'
                      : 'bg-white border-[rgba(88,80,72,0.16)]'
                  }`}
                >
                  <View className="flex-1 mr-2">
                    <Text className="text-sm font-bold text-[#34302B] font-display">
                      Женский (Алёна)
                    </Text>
                    <Text className="text-xs text-[#7F776E] mt-0.5">
                      Мягкий, тёплый голос по умолчанию
                    </Text>
                  </View>
                  {voiceGender === 'female' && <Check size={18} color="#C4552D" />}
                </Pressable>

                <Pressable
                  testID="voice-option-male"
                  onPress={() => void handleSelectVoiceGender('male')}
                  accessibilityRole="button"
                  accessibilityLabel="Выбрать мужской голос Дмитрий"
                  className={`min-h-[56px] rounded-2xl border p-3.5 flex-row items-center justify-between active:scale-[0.98] ${
                    voiceGender === 'male'
                      ? 'bg-[#FFF5EC] border-[#C4552D]'
                      : 'bg-white border-[rgba(88,80,72,0.16)]'
                  }`}
                >
                  <View className="flex-1 mr-2">
                    <Text className="text-sm font-bold text-[#34302B] font-display">
                      Мужской (Дмитрий)
                    </Text>
                    <Text className="text-xs text-[#7F776E] mt-0.5">
                      Спокойный низкий голос с чёткими паузами
                    </Text>
                  </View>
                  {voiceGender === 'male' && <Check size={18} color="#C4552D" />}
                </Pressable>

                <Text className="text-[11px] text-[#7F776E] leading-snug">
                  Нажмите на голос для сохранения и прослушивания примера. Если в телефоне нет
                  отдельного мужского пакета Google TTS, будет включён глубокий мужской тембр.
                </Text>
              </View>
            ) : (
              <>
                {/* Input Form */}
                <View className="my-4">
                  <Text className="text-xs font-semibold text-[#7F776E] mb-1.5">
                    {activeModal === 'chefName' &&
                      'Имя и фамилия кондитера (например, Анна Воронцова):'}
                    {activeModal === 'bakeryName' && 'Бренд кондитера (например, Торты от Анны):'}
                    {activeModal === 'hourlyRate' && 'Ставка кондитера (₽/час):'}
                    {activeModal === 'taxRate' && 'Ставка налога (%):'}
                    {activeModal === 'overhead' && 'Коммуналка и амортизация (%):'}
                    {activeModal === 'packaging' && 'Стоимость комплекта тары (₽):'}
                    {activeModal === 'sbpPhone' && 'Номер телефона для переводов СБП:'}
                    {activeModal === 'sbpBankName' && 'Название банка (например, Т-Банк, Сбер):'}
                    {activeModal === 'sbpRecipientName' && 'Имя получателя:'}
                    {activeModal === 'bankAccount' && '20-значный номер расчетного счета:'}
                  </Text>
                  <TextInput
                    value={inputValue}
                    onChangeText={setInputValue}
                    keyboardType={
                      activeModal === 'sbpPhone'
                        ? 'phone-pad'
                        : activeModal === 'bankAccount'
                          ? 'numeric'
                          : activeModal === 'sbpBankName' ||
                              activeModal === 'sbpRecipientName' ||
                              activeModal === 'bakeryName' ||
                              activeModal === 'chefName'
                            ? 'default'
                            : 'numeric'
                    }
                    className="w-full h-12 rounded-xl bg-white border border-[rgba(88,80,72,0.2)] px-4 font-display text-lg font-bold text-[#34302B]"
                    autoFocus
                    selectTextOnFocus
                  />

                  {/* Quick Presets */}
                  <View className="flex-row flex-wrap gap-2 mt-3">
                    {activeModal === 'hourlyRate' &&
                      [350, 400, 450, 500, 600].map((val) => (
                        <Pressable
                          key={val}
                          onPress={() => setInputValue(String(val))}
                          hitSlop={6}
                          className={`px-3 py-1.5 rounded-lg border ${
                            inputValue === String(val)
                              ? 'bg-[#C4552D] border-[#C4552D]'
                              : 'bg-white border-[rgba(88,80,72,0.15)]'
                          } active:scale-95`}
                        >
                          <Text
                            className={`text-xs font-bold ${
                              inputValue === String(val) ? 'text-white' : 'text-[#34302B]'
                            }`}
                          >
                            {val} ₽
                          </Text>
                        </Pressable>
                      ))}

                    {activeModal === 'taxRate' &&
                      [4, 6].map((val) => (
                        <Pressable
                          key={val}
                          onPress={() => setInputValue(String(val))}
                          hitSlop={6}
                          className={`px-3 py-1.5 rounded-lg border ${
                            inputValue === String(val)
                              ? 'bg-[#C4552D] border-[#C4552D]'
                              : 'bg-white border-[rgba(88,80,72,0.15)]'
                          } active:scale-95`}
                        >
                          <Text
                            className={`text-xs font-bold ${
                              inputValue === String(val) ? 'text-white' : 'text-[#34302B]'
                            }`}
                          >
                            {val}% {val === 4 ? '(Физлица)' : '(Юрлица)'}
                          </Text>
                        </Pressable>
                      ))}

                    {activeModal === 'overhead' &&
                      [5, 8, 10].map((val) => (
                        <Pressable
                          key={val}
                          onPress={() => setInputValue(String(val))}
                          hitSlop={6}
                          className={`px-3 py-1.5 rounded-lg border ${
                            inputValue === String(val)
                              ? 'bg-[#C4552D] border-[#C4552D]'
                              : 'bg-white border-[rgba(88,80,72,0.15)]'
                          } active:scale-95`}
                        >
                          <Text
                            className={`text-xs font-bold ${
                              inputValue === String(val) ? 'text-white' : 'text-[#34302B]'
                            }`}
                          >
                            {val}%
                          </Text>
                        </Pressable>
                      ))}

                    {activeModal === 'packaging' &&
                      [180, 280, 450].map((val) => (
                        <Pressable
                          key={val}
                          onPress={() => setInputValue(String(val))}
                          hitSlop={6}
                          className={`px-3 py-1.5 rounded-lg border ${
                            inputValue === String(val)
                              ? 'bg-[#C4552D] border-[#C4552D]'
                              : 'bg-white border-[rgba(88,80,72,0.15)]'
                          } active:scale-95`}
                        >
                          <Text
                            className={`text-xs font-bold ${
                              inputValue === String(val) ? 'text-white' : 'text-[#34302B]'
                            }`}
                          >
                            {val} ₽ {val === 280 ? '(Стандарт)' : ''}
                          </Text>
                        </Pressable>
                      ))}
                  </View>
                </View>

                {/* Actions */}
                <View className="flex-row gap-3 pt-2">
                  <View className="flex-1">
                    <KitchenButton
                      title="Отмена"
                      variant="secondary"
                      size="base"
                      onPress={closeModal}
                    />
                  </View>
                  <View className="flex-1">
                    <KitchenButton
                      title={isSaved ? '✓ Сохранено' : isSaving ? 'Запись...' : 'Сохранить'}
                      accessibilityLabel="Сохранить"
                      variant={isSaved ? 'success' : 'primary'}
                      size="base"
                      onPress={handleSave}
                      disabled={isSaving || isSaved}
                    />
                  </View>
                </View>
              </>
            )}
          </Pressable>
        </Pressable>
      </Modal>
    </KitchenScreen>
  );
}
