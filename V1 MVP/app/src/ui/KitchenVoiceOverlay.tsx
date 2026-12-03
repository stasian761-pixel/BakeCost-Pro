import { type KitchenVoiceStatus, useKitchenVoice } from '@/core/hooks/useKitchenVoice';
import type {
  VoiceActionIcon,
  VoiceSuggestionCandidate,
} from '@/core/services/voice-command-parser';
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
  Send,
  Settings,
  ShoppingBag,
  Square,
  Volume2,
  X,
} from 'lucide-react-native';
import type React from 'react';
import { useEffect, useRef, useState } from 'react';
import { Modal, Pressable, ScrollView, Text, TextInput, View } from 'react-native';

export interface KitchenVoiceOverlayProps {
  visible: boolean;
  status: KitchenVoiceStatus;
  liveTranscript: string;
  volumeLevel?: number;
  spokenResponse: string | null;
  errorMessage: string | null;
  suggestions: VoiceSuggestionCandidate[];
  onClose: () => void;
  onStopListening: () => void;
  onRetryListening: () => void;
  onSubmitManualText: (text: string) => void;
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

function getStatusHeadline(status: KitchenVoiceStatus): string {
  switch (status) {
    case 'listening':
      return 'Слушаю вашу команду...';
    case 'processing':
      return 'Подбираю действие...';
    case 'executed':
      return 'Команда выполнена';
    case 'suggesting':
      return 'Уточните, что именно открыть?';
    case 'error':
      return 'Не удалось распознать';
    default:
      return 'Голосовой помощник';
  }
}

/**
 * Полнофункциональный кухонный оверлей голосового помощника (VF-013).
 * Все кнопки действий и подсказок соответствуют кухонной эргономике (>= 56 dp),
 * строгий запрет чистого черного цвета #000000.
 */
export const KitchenVoiceOverlay: React.FC<KitchenVoiceOverlayProps> = ({
  visible,
  status,
  liveTranscript,
  volumeLevel = 0,
  spokenResponse,
  errorMessage,
  suggestions,
  onClose,
  onStopListening,
  onRetryListening,
  onSubmitManualText,
  onSelectSuggestion,
}) => {
  const [manualText, setManualText] = useState(liveTranscript);
  const hasUserEditedRef = useRef(false);

  useEffect(() => {
    if (!visible) {
      hasUserEditedRef.current = false;
      setManualText('');
      return;
    }
    if (status === 'listening' && !liveTranscript) {
      hasUserEditedRef.current = false;
      setManualText('');
      return;
    }
    if (liveTranscript && !hasUserEditedRef.current) {
      setManualText(liveTranscript);
    }
  }, [visible, status, liveTranscript]);

  const handleManualTextChange = (value: string) => {
    hasUserEditedRef.current = true;
    setManualText(value);
  };

  const handleManualSend = () => {
    const clean = manualText.trim();
    if (!clean) return;
    hasUserEditedRef.current = false;
    onSubmitManualText(clean);
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View
        testID="kitchen-voice-overlay"
        style={{ backgroundColor: 'rgba(52, 48, 43, 0.58)' }}
        className="flex-1 justify-end sm:justify-center items-center p-4"
      >
        <View className="w-full max-w-md rounded-3xl bg-[#FAF7F2] border border-[rgba(88,80,72,0.18)] p-5 shadow-2xl">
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
                  {getStatusHeadline(status)}
                </Text>
                <Text className="text-xs text-[#7F776E] font-sans">Кухонный помощник без рук</Text>
                {status === 'listening' && (
                  <View
                    testID="voice-volume-meter"
                    className="mt-1.5 h-1.5 w-full rounded-full bg-[#E8CBB5]/50 overflow-hidden"
                  >
                    <View
                      style={{ width: `${Math.max(12, Math.round(volumeLevel * 100))}%` }}
                      className="h-full rounded-full bg-[#C4552D]"
                    />
                  </View>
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
            {/* Живая расшифровка речи */}
            <View
              testID="voice-transcript-box"
              className="rounded-2xl bg-white border border-[rgba(88,80,72,0.1)] p-3.5"
            >
              <Text className="text-[11px] font-semibold uppercase tracking-wider text-[#7F776E] mb-1">
                Распознанная фраза
              </Text>
              <Text className="text-sm font-semibold text-[#34302B] font-sans leading-snug">
                {liveTranscript
                  ? `«${liveTranscript}»`
                  : 'Скажите, например: «Пересчитай форму на 22», «Сколько стоит масло?» или «Запиши к заказу Марины: без орехов»'}
              </Text>
            </View>

            {/* Голосовой ответ помощника (TTS) */}
            {spokenResponse && (
              <View
                testID="voice-spoken-response-box"
                className="rounded-2xl bg-[#EAF5EC] border border-[#4E8657]/35 p-3.5 flex-row items-start gap-2.5"
              >
                <Volume2 size={18} color="#2A5932" />
                <Text className="text-xs font-semibold text-[#2A5932] flex-1 leading-snug">
                  {spokenResponse}
                </Text>
              </View>
            )}

            {/* Сообщение об ошибке / отсутствии микрофона */}
            {errorMessage && (
              <View className="rounded-2xl bg-[#FFF5EC] border border-[#C4552D]/35 p-3">
                <Text className="text-xs font-medium text-[#8F4E00] leading-snug">
                  {errorMessage}
                </Text>
              </View>
            )}

            {/* Крупные кнопки смыслового выбора (>= 56 dp) */}
            {(status === 'suggesting' || status === 'error') && suggestions.length > 0 && (
              <View testID="voice-suggestions-list" className="gap-2 mt-1">
                <Text className="text-xs font-bold text-[#7F776E] px-1">
                  Близкие по смыслу действия:
                </Text>
                {suggestions.map((item, idx) => (
                  <Pressable
                    key={`${item.intent}-${idx}`}
                    testID={`voice-suggestion-btn-${idx}`}
                    onPress={() => onSelectSuggestion(item)}
                    accessibilityRole="button"
                    accessibilityLabel={item.label}
                    className="min-h-[56px] w-full rounded-2xl bg-white border border-[rgba(88,80,72,0.16)] px-4 py-3 flex-row items-center gap-3 shadow-sm active:scale-[0.98]"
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

          {/* Ручной ввод команды (резервный режим для шумной кухни / браузера) */}
          <View className="flex-row items-center gap-2 mb-3">
            <TextInput
              testID="voice-manual-input"
              value={manualText}
              onChangeText={handleManualTextChange}
              placeholder="Или введите команду текстом..."
              placeholderTextColor="#9A9188"
              onSubmitEditing={handleManualSend}
              returnKeyType="send"
              className="flex-1 min-h-[48px] rounded-xl bg-white border border-[rgba(88,80,72,0.16)] px-3.5 text-sm text-[#34302B]"
            />
            <Pressable
              testID="voice-manual-submit-btn"
              onPress={handleManualSend}
              accessibilityRole="button"
              accessibilityLabel="Выполнить введённую команду"
              className="w-12 h-12 rounded-xl bg-[#4E8657] items-center justify-center active:scale-95"
            >
              <Send size={18} color="#FCFBF9" />
            </Pressable>
          </View>

          {/* Главные кнопки управления (>= 56 dp) */}
          {status === 'listening' ? (
            <Pressable
              testID="voice-stop-record-btn"
              onPress={onStopListening}
              accessibilityRole="button"
              accessibilityLabel="Остановить запись"
              className="min-h-[56px] w-full rounded-2xl bg-[#C4552D] flex-row items-center justify-center gap-2.5 shadow-sm active:scale-[0.98]"
            >
              <Square size={18} color="#FCFBF9" />
              <Text className="text-base font-bold text-[#FCFBF9] font-display">
                Остановить и выполнить
              </Text>
            </Pressable>
          ) : (
            <Pressable
              testID="voice-retry-listen-btn"
              onPress={onRetryListening}
              accessibilityRole="button"
              accessibilityLabel="Сказать ещё раз"
              className="min-h-[56px] w-full rounded-2xl bg-[#C4552D] flex-row items-center justify-center gap-2.5 shadow-sm active:scale-[0.98]"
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
 * Компактный глобальный контроллер с плавающей кнопкой микрофона для второстепенных экранов.
 * Размещается в корневом лэйауте поверх экранов (тач-зона 48x48 dp).
 */
export const GlobalKitchenVoiceLauncher: React.FC<{ hideTriggerButton?: boolean }> = ({
  hideTriggerButton = false,
}) => {
  const voice = useKitchenVoice();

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
            className="w-12 h-12 rounded-full bg-[#C4552D] items-center justify-center shadow-lg border border-[#FCFBF9]/40 active:scale-95"
          >
            <Mic size={22} color="#FCFBF9" />
          </Pressable>
        </View>
      )}

      <KitchenVoiceOverlay
        visible={voice.isOpen}
        status={voice.status}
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
        onSubmitManualText={(text) => {
          void voice.submitManualTranscript(text);
        }}
        onSelectSuggestion={(candidate) => {
          void voice.selectSuggestion(candidate);
        }}
      />
    </>
  );
};
