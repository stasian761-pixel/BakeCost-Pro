import { type KitchenVoiceStatus, useKitchenVoice } from '@/core/hooks/useKitchenVoice';
import type {
  VoiceActionIcon,
  VoiceIntentType,
  VoiceSuggestionCandidate,
} from '@/core/services/voice-command-parser';
import type { VoiceDialogStage } from '@/core/services/voice-dialog-machine';
import { useKitchenVoiceStore } from '@/core/store/kitchen-voice-store';
import {
  Bell,
  Calculator,
  Calendar,
  Check,
  FileEdit,
  Home,
  MessageCircle,
  Mic,
  Phone,
  RotateCcw,
  Ruler,
  Scale,
  Settings,
  ShoppingBag,
  Square,
  Volume2,
  X,
} from 'lucide-react-native';
import type React from 'react';
import { memo, useEffect, useRef } from 'react';
import { Modal, Pressable, ScrollView, Text, View } from 'react-native';

export interface KitchenVoiceOverlayProps {
  visible: boolean;
  status: KitchenVoiceStatus;
  isMicReady?: boolean;
  executedIntent?: VoiceIntentType | null;
  dialogStage?: VoiceDialogStage;
  liveTranscript: string;
  volumeLevel?: number;
  spokenResponse: string | null;
  errorMessage: string | null;
  suggestions: VoiceSuggestionCandidate[];
  onClose: () => void;
  onStopListening: () => void;
  onRetryListening: () => void;
  onSelectSuggestion: (candidate: VoiceSuggestionCandidate) => void;
}

function renderVoiceIcon(icon: VoiceActionIcon, color: string): React.ReactNode {
  switch (icon) {
    case 'ruler':
      return <Ruler size={20} color={color} />;
    case 'scale':
      return <Scale size={20} color={color} />;
    case 'shopping-bag':
      return <ShoppingBag size={20} color={color} />;
    case 'calculator':
      return <Calculator size={20} color={color} />;
    case 'calendar':
      return <Calendar size={20} color={color} />;
    case 'phone':
      return <Phone size={20} color={color} />;
    case 'message':
      return <MessageCircle size={20} color={color} />;
    case 'note':
      return <FileEdit size={20} color={color} />;
    case 'settings':
      return <Settings size={20} color={color} />;
    case 'home':
      return <Home size={20} color={color} />;
    case 'alert':
      return <Bell size={20} color={color} />;
    default:
      return <Mic size={20} color={color} />;
  }
}

function getStatusHeadline(
  status: KitchenVoiceStatus,
  dialogStage: VoiceDialogStage = 'root',
  isMicReady = true,
  executedIntent: VoiceIntentType | null = null,
): string {
  if (dialogStage === 'clarify_add_category' && status === 'suggesting') {
    return 'К какому разделу отнести?';
  }
  if (dialogStage === 'confirm_create_or_edit' && status === 'suggesting') {
    return 'Редактировать или создать новое?';
  }
  if (dialogStage === 'confirm_save_or_preview' && status === 'suggesting') {
    return 'Сохранить в рецепт или проверить?';
  }
  if (
    (dialogStage === 'choose_section' ||
      dialogStage === 'choose_crud' ||
      dialogStage === 'choose_param' ||
      dialogStage === 'offer_variants' ||
      dialogStage === 'ask_goal') &&
    status === 'suggesting'
  ) {
    return 'Уточняем ваш запрос...';
  }

  switch (status) {
    case 'listening':
      return isMicReady ? 'Слушаю вашу команду...' : 'Подключаю микрофон...';
    case 'processing':
      return 'Подбираю действие...';
    case 'executed':
      if (executedIntent === 'ORAL_KITCHEN_MATH') return 'Результат расчёта';
      if (
        executedIntent === 'QUERY_PRICE' ||
        executedIntent === 'QUERY_INFLATION' ||
        executedIntent === 'QUERY_TODAY_ORDERS' ||
        executedIntent === 'QUERY_DASHBOARD_SUMMARY'
      ) {
        return 'Ответ помощника';
      }
      return 'Команда выполнена';
    case 'suggesting':
      return 'Уточните, что именно открыть?';
    case 'error':
      return 'Не удалось распознать';
    default:
      return 'Голосовой помощник';
  }
}

const VoiceLevelMeter = memo<{ volumeLevel: number; isMicReady: boolean }>(
  ({ volumeLevel, isMicReady }) => (
    <View
      testID="voice-volume-meter"
      className="mt-1.5 h-1.5 w-full rounded-full bg-[#E8CBB5]/50 overflow-hidden"
    >
      <View
        style={{
          width: isMicReady ? `${Math.max(6, Math.round(volumeLevel * 100))}%` : '22%',
        }}
        className={`h-full rounded-full ${isMicReady ? 'bg-[#C4552D]' : 'bg-[#D6A684]'}`}
      />
    </View>
  ),
);
VoiceLevelMeter.displayName = 'VoiceLevelMeter';

/**
 * Чисто голосовой оверлей помощника без текстового чата (VF-013).
 * Все кнопки >= 48–56 dp, облегчённые поверхности для плавной работы на слабых смартфонах,
 * строгий запрет чистого черного цвета #000000.
 */
export const KitchenVoiceOverlay: React.FC<KitchenVoiceOverlayProps> = ({
  visible,
  status,
  isMicReady = true,
  executedIntent = null,
  dialogStage = 'root',
  liveTranscript,
  volumeLevel = 0,
  spokenResponse,
  errorMessage,
  suggestions,
  onClose,
  onStopListening,
  onRetryListening,
  onSelectSuggestion,
}) => {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View
        testID="kitchen-voice-overlay"
        style={{ backgroundColor: 'rgba(52, 48, 43, 0.56)' }}
        className="flex-1 justify-end sm:justify-center items-center p-4"
      >
        <View className="w-full max-w-md rounded-3xl bg-[#FAF7F2] border border-[rgba(88,80,72,0.18)] p-5">
          {/* Шапка оверлея */}
          <View className="flex-row items-center justify-between pb-3 border-b border-[rgba(88,80,72,0.1)]">
            <View className="flex-row items-center gap-2.5 flex-1 mr-2">
              <View
                className={`w-12 h-12 rounded-2xl items-center justify-center ${
                  status === 'listening'
                    ? 'bg-[#C4552D]'
                    : status === 'executed'
                      ? 'bg-[#4E8657]'
                      : 'bg-[#F9EFE7] border border-[#E8CBB5]'
                }`}
              >
                {status === 'executed' ? (
                  <Check size={22} color="#FCFBF9" />
                ) : (
                  <Mic size={22} color={status === 'listening' ? '#FCFBF9' : '#C4552D'} />
                )}
              </View>
              <View className="flex-1">
                <Text className="text-base font-bold text-[#34302B] font-display">
                  {getStatusHeadline(status, dialogStage, isMicReady, executedIntent)}
                </Text>
                <Text className="text-xs text-[#7F776E] font-sans">
                  {status === 'listening' && !isMicReady
                    ? 'Подождите секунду, готовлю запись'
                    : 'Голосовой помощник без рук'}
                </Text>
                {status === 'listening' && (
                  <VoiceLevelMeter volumeLevel={volumeLevel} isMicReady={isMicReady} />
                )}
              </View>
            </View>

            <Pressable
              testID="voice-overlay-close-btn"
              onPress={onClose}
              accessibilityRole="button"
              accessibilityLabel="Закрыть голосового помощника"
              className="w-12 h-12 rounded-2xl bg-white border border-[rgba(88,80,72,0.12)] items-center justify-center active:scale-95"
            >
              <X size={20} color="#34302B" />
            </Pressable>
          </View>

          <ScrollView
            className="max-h-96 my-3"
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{ gap: 10 }}
          >
            {/* Живая расшифровка речи (только чтение, без текстового чата) */}
            <View
              testID="voice-transcript-box"
              className="rounded-2xl bg-white border border-[rgba(88,80,72,0.1)] p-3.5"
            >
              <Text className="text-[11px] font-semibold uppercase tracking-wider text-[#7F776E] mb-1">
                Что я услышал
              </Text>
              <Text className="text-sm font-semibold text-[#34302B] font-sans leading-snug">
                {liveTranscript
                  ? `«${liveTranscript}»`
                  : 'Скажите, например: «Пересчитай форму на 22», «Сколько стоит масло?» или «Нужно торт сделать больше и поменять слои»'}
              </Text>
            </View>

            {/* Голосовой ответ / вопрос помощника (TTS) */}
            {spokenResponse && (
              <View
                testID="voice-spoken-response-box"
                className="rounded-2xl bg-[#EAF5EC] border border-[#4E8657]/35 p-3.5 flex-row items-start gap-2.5"
              >
                <Volume2 size={18} color="#2A5932" />
                <Text
                  className={`${
                    status === 'executed' ? 'text-base font-bold' : 'text-xs font-semibold'
                  } text-[#2A5932] flex-1 leading-snug`}
                >
                  {spokenResponse}
                </Text>
              </View>
            )}

            {/* Предупреждение о микрофоне / ошибке */}
            {errorMessage && errorMessage !== spokenResponse && (
              <View className="rounded-2xl bg-[#FFF5EC] border border-[#C4552D]/35 p-3">
                <Text className="text-xs font-medium text-[#8F4E00] leading-snug">
                  {errorMessage}
                </Text>
              </View>
            )}

            {/* Крупные кнопки выбора / шагов сценария (>= 56 dp) */}
            {(status === 'suggesting' || status === 'error') && suggestions.length > 0 && (
              <View testID="voice-suggestions-list" className="gap-2 mt-1">
                <Text className="text-xs font-bold text-[#7F776E] px-1">
                  {dialogStage === 'confirm_save_or_preview'
                    ? 'Выберите режим применения:'
                    : 'Подходящие действия и шаги:'}
                </Text>
                {suggestions.map((item, idx) => (
                  <Pressable
                    key={`${item.intent}-${idx}`}
                    testID={`voice-suggestion-btn-${idx}`}
                    onPress={() => onSelectSuggestion(item)}
                    accessibilityRole="button"
                    accessibilityLabel={item.label}
                    className="min-h-[56px] w-full rounded-2xl bg-white border border-[rgba(88,80,72,0.16)] px-4 py-3 flex-row items-center gap-3 active:scale-[0.98]"
                  >
                    <View className="w-10 h-10 rounded-xl bg-[#F9EFE7] items-center justify-center">
                      {renderVoiceIcon(item.icon, '#C4552D')}
                    </View>
                    <View className="flex-1">
                      <Text className="text-sm font-bold text-[#34302B] font-display">
                        {item.label}
                      </Text>
                      {item.description && (
                        <Text className="text-xs text-[#7F776E] mt-0.5" numberOfLines={2}>
                          {item.description}
                        </Text>
                      )}
                    </View>
                  </Pressable>
                ))}
              </View>
            )}
          </ScrollView>

          {/* Главная кнопка голосового управления (>= 56 dp) */}
          {status === 'listening' ? (
            <Pressable
              testID="voice-stop-record-btn"
              onPress={onStopListening}
              accessibilityRole="button"
              accessibilityLabel="Остановить запись"
              className="min-h-[56px] w-full rounded-2xl bg-[#C4552D] flex-row items-center justify-center gap-2.5 active:scale-[0.98]"
            >
              <Square size={18} color="#FCFBF9" />
              <Text className="text-base font-bold text-[#FCFBF9] font-display">
                Остановить и ответить
              </Text>
            </Pressable>
          ) : (
            <Pressable
              testID="voice-retry-listen-btn"
              onPress={onRetryListening}
              accessibilityRole="button"
              accessibilityLabel="Сказать команду голосом"
              className="min-h-[56px] w-full rounded-2xl bg-[#C4552D] flex-row items-center justify-center gap-2.5 active:scale-[0.98]"
            >
              <RotateCcw size={18} color="#FCFBF9" />
              <Text className="text-base font-bold text-[#FCFBF9] font-display">
                Сказать команду голосом
              </Text>
            </Pressable>
          )}
        </View>
      </View>
    </Modal>
  );
};

/**
 * Изолированный глобальный контроллер голосового помощника.
 * Принимает вызовы через Zustand-стор (0 перерисовок Главного экрана).
 */
export const GlobalKitchenVoiceLauncher: React.FC<{
  hideTriggerButton?: boolean;
  isGlobalHost?: boolean;
}> = ({ hideTriggerButton = false, isGlobalHost = false }) => {
  const voice = useKitchenVoice();
  const openRequestCount = useKitchenVoiceStore((state) => state.openRequestCount);
  const setGlobalHostMounted = useKitchenVoiceStore((state) => state.setGlobalHostMounted);
  const lastHandledCountRef = useRef(openRequestCount);

  useEffect(() => {
    if (!isGlobalHost) return;
    setGlobalHostMounted(true);
    return () => {
      setGlobalHostMounted(false);
    };
  }, [isGlobalHost, setGlobalHostMounted]);

  useEffect(() => {
    if (openRequestCount > lastHandledCountRef.current) {
      lastHandledCountRef.current = openRequestCount;
      void voice.openAndListen();
    }
  }, [openRequestCount, voice]);

  return (
    <>
      {!hideTriggerButton && (
        <View
          style={{ position: 'absolute', right: 16, bottom: 92, zIndex: 40 }}
          pointerEvents="box-none"
        >
          <Pressable
            testID="global-voice-mic-fab"
            onPress={() => {
              void voice.openAndListen();
            }}
            accessibilityRole="button"
            accessibilityLabel="Открыть голосового помощника"
            className="w-12 h-12 rounded-full bg-[#C4552D] items-center justify-center border border-[#FCFBF9]/40 active:scale-95"
          >
            <Mic size={22} color="#FCFBF9" />
          </Pressable>
        </View>
      )}

      <KitchenVoiceOverlay
        visible={voice.isOpen}
        status={voice.status}
        isMicReady={voice.isMicReady}
        executedIntent={voice.executedIntent}
        dialogStage={voice.dialogStage}
        liveTranscript={voice.liveTranscript}
        volumeLevel={voice.volumeLevel}
        spokenResponse={voice.spokenResponse}
        errorMessage={voice.errorMessage}
        suggestions={voice.suggestions}
        onClose={voice.closeOverlay}
        onStopListening={voice.stopAndAnalyze}
        onRetryListening={() => {
          void voice.openAndListen();
        }}
        onSelectSuggestion={(candidate) => {
          void voice.selectSuggestion(candidate);
        }}
      />
    </>
  );
};

/**
 * Запасной контейнер для изолированного рендера DashboardScreen (например, в тестах без RootLayout).
 */
export const DashboardVoiceFallbackHost: React.FC = () => {
  const globalHostMounted = useKitchenVoiceStore((state) => state.globalHostMounted);
  if (globalHostMounted) return null;
  return <GlobalKitchenVoiceLauncher hideTriggerButton />;
};
