import { KitchenHaptics } from '@/core/services/kitchen-haptics';
import {
  abortVoiceListening,
  executeParsedVoiceAction,
  isKitchenVoiceSpeaking,
  isSpeechRecognitionSupported,
  requestVoicePermissions,
  speakKitchenReply,
  startVoiceListening,
  stopKitchenReply,
  stopVoiceListening,
} from '@/core/services/kitchen-voice-service';
import type { VoiceAddEntityCategory } from '@/core/services/voice-add-classifier';
import {
  type VoiceSuggestionCandidate,
  parseKitchenVoiceCommand,
} from '@/core/services/voice-command-parser';
import {
  INITIAL_VOICE_DIALOG_STATE,
  type VoiceDialogStage,
  type VoiceDialogState,
  askSaveOrPreviewDialogStep,
  stepVoiceDialog,
} from '@/core/services/voice-dialog-machine';
import {
  getCachedVoiceClientNames,
  getVoiceSearchSnapshot,
} from '@/core/services/voice-semantic-search';
import { getCachedVoiceGender, loadVoiceGender } from '@/core/services/voice-settings-storage';
import type { VoiceIntentType, VoiceSectionId } from '@/core/services/voice-types';
import { useRouter } from 'expo-router';
import { useSpeechRecognitionEvent } from 'expo-speech-recognition';
import { useCallback, useEffect, useRef, useState } from 'react';

export type KitchenVoiceStatus =
  | 'idle'
  | 'listening'
  | 'processing'
  | 'suggesting'
  | 'executed'
  | 'error';

export interface UseKitchenVoiceReturn {
  isOpen: boolean;
  status: KitchenVoiceStatus;
  isMicReady: boolean;
  executedIntent: VoiceIntentType | null;
  dialogStage: VoiceDialogStage;
  liveTranscript: string;
  volumeLevel: number;
  spokenResponse: string | null;
  errorMessage: string | null;
  suggestions: VoiceSuggestionCandidate[];
  isRecognitionAvailable: boolean;
  openAndListen: () => Promise<void>;
  stopAndAnalyze: () => void;
  submitManualTranscript: (text: string) => Promise<void>;
  selectSuggestion: (candidate: VoiceSuggestionCandidate) => Promise<void>;
  closeOverlay: () => void;
}

const ANTI_ECHO_TAIL_MS = 230;
const MIC_CONNECT_HINT_MS = 2500;
const MIC_COLD_START_RETRY_MS = 6500;

function isInformationalVoiceIntent(intent: VoiceIntentType): boolean {
  return (
    intent === 'ORAL_KITCHEN_MATH' ||
    intent === 'QUERY_PRICE' ||
    intent === 'QUERY_INFLATION' ||
    intent === 'QUERY_TODAY_ORDERS' ||
    intent === 'QUERY_DASHBOARD_SUMMARY'
  );
}

/**
 * Выбирает наиболее подходящую по смыслу альтернативу среди до 5 вариантов распознавания речи.
 */
export function selectBestRecognizedTranscript(
  alternatives: readonly string[],
  knownClientNames: readonly string[],
): string {
  const cleaned = alternatives.map((item) => item.trim()).filter((item) => item.length > 0);
  if (cleaned.length <= 1) {
    return cleaned[0] ?? '';
  }

  let bestTranscript = cleaned[0];
  let bestScore = -1;

  for (const candidate of cleaned) {
    const parsed = parseKitchenVoiceCommand(candidate, { knownClientNames });
    const score = parsed.shouldAutoExecute ? parsed.confidence + 50 : parsed.confidence;
    if (score > bestScore) {
      bestScore = score;
      bestTranscript = candidate;
    }
  }

  return bestTranscript;
}

/**
 * Контекстный хук чисто голосового помощника (VF-013):
 * - мгновенный старт микрофона без блокирующего SQLite-запроса;
 * - квантование громкости для плавности на бюджетных телефонах;
 * - многошаговый диалог с авто-включением микрофона и паузой против эха.
 */
export function useKitchenVoice(): UseKitchenVoiceReturn {
  const router = useRouter();
  const [isOpen, setIsOpen] = useState(false);
  const [status, setStatus] = useState<KitchenVoiceStatus>('idle');
  const [isMicReady, setIsMicReady] = useState(false);
  const [executedIntent, setExecutedIntent] = useState<VoiceIntentType | null>(null);
  const [dialogStage, setDialogStage] = useState<VoiceDialogStage>('root');
  const [liveTranscript, setLiveTranscript] = useState('');
  const [volumeLevel, setVolumeLevel] = useState(0);
  const [spokenResponse, setSpokenResponse] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [suggestions, setSuggestions] = useState<VoiceSuggestionCandidate[]>([]);
  const [isRecognitionAvailable, setIsRecognitionAvailable] = useState(true);

  const isOverlayOpenRef = useRef(false);
  const isActiveSessionRef = useRef(false);
  const isMicReadyRef = useRef(false);
  const activeSessionIdRef = useRef(0);
  const busyRetryUsedRef = useRef(false);
  const coldRetryUsedRef = useRef(false);
  const latestTranscriptRef = useRef('');
  const statusRef = useRef<KitchenVoiceStatus>('idle');
  const dialogStateRef = useRef<VoiceDialogState>(INITIAL_VOICE_DIALOG_STATE);
  const lastVolumeStepRef = useRef(-1);
  const autoCloseTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const autoListenTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const connectHintTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const connectWatchdogTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    statusRef.current = status;
  }, [status]);

  const clearTimers = useCallback(() => {
    if (autoCloseTimerRef.current) {
      clearTimeout(autoCloseTimerRef.current);
      autoCloseTimerRef.current = null;
    }
    if (autoListenTimerRef.current) {
      clearTimeout(autoListenTimerRef.current);
      autoListenTimerRef.current = null;
    }
    if (connectHintTimerRef.current) {
      clearTimeout(connectHintTimerRef.current);
      connectHintTimerRef.current = null;
    }
    if (connectWatchdogTimerRef.current) {
      clearTimeout(connectWatchdogTimerRef.current);
      connectWatchdogTimerRef.current = null;
    }
  }, []);

  useEffect(() => {
    void isSpeechRecognitionSupported().then(setIsRecognitionAvailable);
    // Фоновый прогрев кэша БД и настройки голоса, чтобы первый запуск микрофона был мгновенным
    void loadVoiceGender();
    void getVoiceSearchSnapshot().catch(() => {});

    return () => {
      clearTimers();
    };
  }, [clearTimers]);

  const markMicReady = useCallback(() => {
    if (isMicReadyRef.current) return;
    isMicReadyRef.current = true;
    setIsMicReady(true);
    setErrorMessage(null);
    if (connectHintTimerRef.current) {
      clearTimeout(connectHintTimerRef.current);
      connectHintTimerRef.current = null;
    }
    if (connectWatchdogTimerRef.current) {
      clearTimeout(connectWatchdogTimerRef.current);
      connectWatchdogTimerRef.current = null;
    }
    void KitchenHaptics.lightTap();
  }, []);

  const beginMicCapture = useCallback(async () => {
    if (!isOverlayOpenRef.current) return;

    const available = await isSpeechRecognitionSupported();
    setIsRecognitionAvailable(available);

    if (!available) {
      setStatus('suggesting');
      statusRef.current = 'suggesting';
      setIsMicReady(false);
      isMicReadyRef.current = false;
      setErrorMessage(
        'На этом устройстве недоступен голосовой ввод (Google Speech Services). Выберите нужное действие кнопкой:',
      );
      setSuggestions(parseKitchenVoiceCommand('').suggestions);
      return;
    }

    const granted = await requestVoicePermissions();
    if (!granted) {
      setStatus('error');
      statusRef.current = 'error';
      setIsMicReady(false);
      isMicReadyRef.current = false;
      setErrorMessage(
        'Разрешите доступ к микрофону в настройках устройства или выберите действие:',
      );
      setSuggestions(parseKitchenVoiceCommand('').suggestions);
      void KitchenHaptics.warning();
      return;
    }

    try {
      clearTimers();
      activeSessionIdRef.current += 1;
      const capturedSessionId = activeSessionIdRef.current;
      latestTranscriptRef.current = '';
      lastVolumeStepRef.current = -1;
      isMicReadyRef.current = false;
      setIsMicReady(false);
      setLiveTranscript('');
      setVolumeLevel(0);
      setErrorMessage(null);
      isActiveSessionRef.current = true;
      setStatus('listening');
      statusRef.current = 'listening';
      await startVoiceListening();

      const isTestEnv = typeof process !== 'undefined' && Boolean(process.env?.VITEST);
      if (
        !isTestEnv &&
        isOverlayOpenRef.current &&
        activeSessionIdRef.current === capturedSessionId
      ) {
        connectHintTimerRef.current = setTimeout(() => {
          if (
            isOverlayOpenRef.current &&
            isActiveSessionRef.current &&
            activeSessionIdRef.current === capturedSessionId &&
            !isMicReadyRef.current
          ) {
            setErrorMessage('Микрофон подключается, подождите секунду...');
          }
        }, MIC_CONNECT_HINT_MS);

        connectWatchdogTimerRef.current = setTimeout(() => {
          if (
            isOverlayOpenRef.current &&
            isActiveSessionRef.current &&
            activeSessionIdRef.current === capturedSessionId &&
            !isMicReadyRef.current
          ) {
            if (!coldRetryUsedRef.current) {
              coldRetryUsedRef.current = true;
              isActiveSessionRef.current = false;
              abortVoiceListening();
              autoListenTimerRef.current = setTimeout(() => {
                if (isOverlayOpenRef.current) {
                  void beginMicCapture();
                }
              }, 250);
            } else {
              isActiveSessionRef.current = false;
              abortVoiceListening();
              setStatus('error');
              statusRef.current = 'error';
              setErrorMessage(
                'Микрофон на устройстве долго запускается. Нажмите «Сказать команду голосом» или выберите действие:',
              );
              setSuggestions(parseKitchenVoiceCommand('').suggestions);
            }
          }
        }, MIC_COLD_START_RETRY_MS);
      }
    } catch {
      isActiveSessionRef.current = false;
      isMicReadyRef.current = false;
      setIsMicReady(false);
      setStatus('error');
      statusRef.current = 'error';
      setErrorMessage('Не удалось запустить микрофон. Выберите действие или повторите:');
      setSuggestions(parseKitchenVoiceCommand('').suggestions);
    }
  }, [clearTimers]);

  const waitForTtsAndResumeMic = useCallback(
    async (attempt = 0) => {
      if (!isOverlayOpenRef.current || isActiveSessionRef.current) return;
      const stillSpeaking = await isKitchenVoiceSpeaking();
      if (stillSpeaking && attempt < 16) {
        autoListenTimerRef.current = setTimeout(() => {
          void waitForTtsAndResumeMic(attempt + 1);
        }, 250);
        return;
      }
      if (isOverlayOpenRef.current && !isActiveSessionRef.current) {
        void beginMicCapture();
      }
    },
    [beginMicCapture],
  );

  const scheduleAutoResumeMic = useCallback(async () => {
    const isTestEnv = typeof process !== 'undefined' && Boolean(process.env?.VITEST);
    if (isTestEnv || !isOverlayOpenRef.current) return;

    const available = await isSpeechRecognitionSupported();
    if (!available || !isOverlayOpenRef.current) return;

    clearTimers();
    autoListenTimerRef.current = setTimeout(() => {
      void waitForTtsAndResumeMic(0);
    }, ANTI_ECHO_TAIL_MS);
  }, [clearTimers, waitForTtsAndResumeMic]);

  const applyDialogOutcome = useCallback(
    async (outcome: ReturnType<typeof stepVoiceDialog>) => {
      dialogStateRef.current = outcome.nextState;
      setDialogStage(outcome.nextState.stage);
      setSuggestions(outcome.suggestions);
      setErrorMessage(outcome.isErrorBanner ? outcome.ttsMessage : null);

      if (outcome.executeCandidate) {
        const execResult = await executeParsedVoiceAction(outcome.executeCandidate, router, {
          speak: true,
          onBeforeSpeak: (preview) => {
            setExecutedIntent(preview.intent);
            setSpokenResponse(preview.spokenMessage);
            setStatus('executed');
            statusRef.current = 'executed';
          },
        });
        setExecutedIntent(execResult.intent);
        setSpokenResponse(execResult.spokenMessage);
        setStatus('executed');
        statusRef.current = 'executed';

        clearTimers();
        if (!isInformationalVoiceIntent(execResult.intent)) {
          autoCloseTimerRef.current = setTimeout(() => {
            isOverlayOpenRef.current = false;
            setIsOpen(false);
            setStatus('idle');
            statusRef.current = 'idle';
          }, 1600);
        }
        return;
      }

      setStatus('suggesting');
      statusRef.current = 'suggesting';
      setSpokenResponse(outcome.ttsMessage);
      void KitchenHaptics.warning();
      await speakKitchenReply(outcome.ttsMessage, getCachedVoiceGender());

      if (outcome.shouldAutoListenAfterTts) {
        await scheduleAutoResumeMic();
      }
    },
    [router, clearTimers, scheduleAutoResumeMic],
  );

  const processTranscript = useCallback(
    async (transcriptText: string) => {
      const cleanText = transcriptText.trim();
      setStatus('processing');
      statusRef.current = 'processing';
      setErrorMessage(null);
      if (cleanText) {
        setLiveTranscript(cleanText);
        latestTranscriptRef.current = cleanText;
      }

      let clientNames = getCachedVoiceClientNames();
      let goalSnapshot = {
        pantryNames: [] as string[],
        subRecipeNames: [] as string[],
        dessertNames: [] as string[],
        orderClientNames: [] as string[],
      };
      try {
        const snapshot = await getVoiceSearchSnapshot();
        clientNames = snapshot.clientNames;
        goalSnapshot = {
          pantryNames: snapshot.pantry.map((i) => i.name),
          subRecipeNames: snapshot.subRecipes.map((s) => s.name),
          dessertNames: snapshot.desserts.map((d) => d.name),
          orderClientNames: snapshot.clientNames,
        };
      } catch {
        // Fallback на уже известные имена при сбое кэша
      }

      const parsed = cleanText
        ? parseKitchenVoiceCommand(cleanText, { knownClientNames: clientNames })
        : null;

      const gender = await loadVoiceGender();
      const outcome = stepVoiceDialog({
        state: dialogStateRef.current,
        rawTranscript: cleanText,
        parsedCommand: parsed,
        gender,
        goalSnapshot,
      });

      await applyDialogOutcome(outcome);
    },
    [applyDialogOutcome],
  );

  useSpeechRecognitionEvent('start', () => {
    if (!isActiveSessionRef.current) return;
    setStatus('listening');
    statusRef.current = 'listening';
    markMicReady();
  });

  useSpeechRecognitionEvent('speechstart', () => {
    if (!isActiveSessionRef.current) return;
    markMicReady();
  });

  useSpeechRecognitionEvent('volumechange', (event) => {
    if (!isActiveSessionRef.current) return;
    markMicReady();
    const normalizedVolume = Math.min(1, Math.max(0, (event.value + 2) / 10));
    const quantizedStep = Math.round(normalizedVolume * 10);
    if (quantizedStep !== lastVolumeStepRef.current) {
      lastVolumeStepRef.current = quantizedStep;
      setVolumeLevel(quantizedStep / 10);
    }
  });

  useSpeechRecognitionEvent('result', (event) => {
    if (!isActiveSessionRef.current) return;
    markMicReady();
    const rawAlternatives = event.results
      .map((item) => item?.transcript ?? '')
      .filter((t) => t.trim().length > 0);

    const bestTranscript =
      rawAlternatives.length > 0
        ? selectBestRecognizedTranscript(rawAlternatives, getCachedVoiceClientNames())
        : '';

    if (bestTranscript) {
      latestTranscriptRef.current = bestTranscript;
      setLiveTranscript(bestTranscript);
    }

    if (event.isFinal && bestTranscript) {
      isActiveSessionRef.current = false;
      clearTimers();
      setVolumeLevel(0);
      void processTranscript(bestTranscript);
    }
  });

  useSpeechRecognitionEvent('error', (event) => {
    if (!isActiveSessionRef.current) return;
    isActiveSessionRef.current = false;
    clearTimers();
    isMicReadyRef.current = false;
    setIsMicReady(false);
    setVolumeLevel(0);

    if (event.error === 'not-allowed') {
      setStatus('error');
      statusRef.current = 'error';
      setErrorMessage('Нет доступа к микрофону. Включите разрешение в настройках устройства.');
      setSuggestions(parseKitchenVoiceCommand('').suggestions);
      void KitchenHaptics.warning();
      return;
    }

    const rescuedTranscript = latestTranscriptRef.current.trim();
    if (rescuedTranscript) {
      void processTranscript(rescuedTranscript);
      return;
    }

    if (event.error === 'busy' && !busyRetryUsedRef.current && isOverlayOpenRef.current) {
      busyRetryUsedRef.current = true;
      autoListenTimerRef.current = setTimeout(() => {
        if (isOverlayOpenRef.current) {
          void beginMicCapture();
        }
      }, 350);
      return;
    }

    if (
      event.error === 'audio-capture' ||
      event.error === 'service-not-allowed' ||
      event.error === 'language-not-supported' ||
      event.error === 'network'
    ) {
      setStatus('error');
      statusRef.current = 'error';
      setErrorMessage(
        event.error === 'network'
          ? 'Для распознавания речи нужен интернет или голосовой пакет на телефоне. Выберите действие:'
          : 'Микрофон временно недоступен на устройстве. Повторите попытку или выберите действие:',
      );
      setSuggestions(parseKitchenVoiceCommand('').suggestions);
      void KitchenHaptics.warning();
      return;
    }

    // При отсутствии речи («no-speech» / «speech-timeout») запускаем диалог «повторить» -> «варианты»
    void processTranscript('');
  });

  useSpeechRecognitionEvent('end', () => {
    setVolumeLevel(0);
    if (isActiveSessionRef.current && statusRef.current === 'listening') {
      isActiveSessionRef.current = false;
      clearTimers();
      const captured = latestTranscriptRef.current.trim();
      void processTranscript(captured);
    }
  });

  const openAndListen = useCallback(async () => {
    clearTimers();
    void KitchenHaptics.tap();
    isOverlayOpenRef.current = true;
    busyRetryUsedRef.current = false;
    coldRetryUsedRef.current = false;
    dialogStateRef.current = INITIAL_VOICE_DIALOG_STATE;
    setDialogStage('root');
    setExecutedIntent(null);
    setIsOpen(true);
    setSpokenResponse(null);
    setErrorMessage(null);
    setSuggestions([]);

    await beginMicCapture();
  }, [beginMicCapture, clearTimers]);

  const stopAndAnalyze = useCallback(() => {
    void KitchenHaptics.lightTap();
    clearTimers();
    setVolumeLevel(0);
    stopVoiceListening();
    const captured = (latestTranscriptRef.current || liveTranscript).trim();
    isActiveSessionRef.current = false;
    void processTranscript(captured);
  }, [clearTimers, liveTranscript, processTranscript]);

  const submitManualTranscript = useCallback(
    async (text: string) => {
      clearTimers();
      isActiveSessionRef.current = false;
      setVolumeLevel(0);
      stopVoiceListening();
      await processTranscript(text);
    },
    [processTranscript, clearTimers],
  );

  const selectSuggestion = useCallback(
    async (candidate: VoiceSuggestionCandidate) => {
      clearTimers();
      isActiveSessionRef.current = false;
      setVolumeLevel(0);
      void KitchenHaptics.tap();

      const p = candidate.params ?? {};

      // Если пользователь нажал кнопку диалогового перехода («Выбрать вкладку» / «Раздел» / «Создание или Редактирование»)
      if (p.dialogAction === 'show_sections') {
        const out = stepVoiceDialog({
          state: { stage: 'offer_variants', missCount: 2 },
          rawTranscript: 'да',
          parsedCommand: null,
          gender: getCachedVoiceGender(),
        });
        await applyDialogOutcome(out);
        return;
      }

      if (typeof p.dialogSection === 'string' && !p.dialogCrud) {
        const sectionName =
          p.dialogSection === 'orders'
            ? 'Заказы'
            : p.dialogSection === 'pantry'
              ? 'Кладовая'
              : 'Десерты';
        const out = stepVoiceDialog({
          state: { stage: 'choose_section', missCount: 0 },
          rawTranscript: sectionName,
          parsedCommand: null,
          gender: getCachedVoiceGender(),
        });
        await applyDialogOutcome(out);
        return;
      }

      // Кнопки диалогового уточнения категории и выбора «Создать vs Редактировать»
      if (typeof p.dialogAddCategory === 'string' && !p.dialogAddCrud) {
        const catLabelMap: Record<VoiceAddEntityCategory, string> = {
          subrecipe: 'заготовка',
          pantry: 'кладовая',
          dessert: 'десерт',
          order: 'заказ',
          quote: 'смета',
        };
        const cat = p.dialogAddCategory as VoiceAddEntityCategory;
        const subject = typeof p.dialogAddSubject === 'string' ? p.dialogAddSubject : '';
        let snapshotArg = {
          pantryNames: [] as string[],
          subRecipeNames: [] as string[],
          dessertNames: [] as string[],
          orderClientNames: [] as string[],
        };
        try {
          const snap = await getVoiceSearchSnapshot();
          snapshotArg = {
            pantryNames: snap.pantry.map((i) => i.name),
            subRecipeNames: snap.subRecipes.map((s) => s.name),
            dessertNames: snap.desserts.map((d) => d.name),
            orderClientNames: snap.clientNames,
          };
        } catch {
          // Безопасный фоллбэк без блокировки UI
        }
        const out = stepVoiceDialog({
          state: {
            stage: 'clarify_add_category',
            missCount: 0,
            pendingAddSubject: subject,
          },
          rawTranscript: catLabelMap[cat] ?? 'десерт',
          parsedCommand: null,
          gender: getCachedVoiceGender(),
          goalSnapshot: snapshotArg,
        });
        await applyDialogOutcome(out);
        return;
      }

      if (typeof p.dialogCrud === 'string' && typeof p.dialogSection === 'string') {
        const crudWord = p.dialogCrud === 'create' ? 'создание' : 'редактирование';
        const out = stepVoiceDialog({
          state: {
            stage: 'choose_crud',
            missCount: 0,
            selectedSection: p.dialogSection as VoiceSectionId,
          },
          rawTranscript: crudWord,
          parsedCommand: null,
          gender: getCachedVoiceGender(),
        });
        await applyDialogOutcome(out);
        return;
      }

      // Защита рецепта перед перезаписью (если ещё не выбран режим preview / save)
      if (candidate.requiresSaveConfirmation && !p.voiceSaveMode) {
        const out = askSaveOrPreviewDialogStep(candidate, dialogStateRef.current.selectedSection);
        await applyDialogOutcome(out);
        return;
      }

      const execResult = await executeParsedVoiceAction(candidate, router, {
        speak: true,
        onBeforeSpeak: (preview) => {
          setExecutedIntent(preview.intent);
          setSpokenResponse(preview.spokenMessage);
          setStatus('executed');
          statusRef.current = 'executed';
        },
      });
      setExecutedIntent(execResult.intent);
      setSpokenResponse(execResult.spokenMessage);
      setStatus('executed');
      statusRef.current = 'executed';
      dialogStateRef.current = INITIAL_VOICE_DIALOG_STATE;
      setDialogStage('root');

      if (!isInformationalVoiceIntent(execResult.intent)) {
        autoCloseTimerRef.current = setTimeout(() => {
          isOverlayOpenRef.current = false;
          setIsOpen(false);
          setStatus('idle');
          statusRef.current = 'idle';
        }, 1200);
      }
    },
    [applyDialogOutcome, router, clearTimers],
  );

  const closeOverlay = useCallback(() => {
    clearTimers();
    activeSessionIdRef.current += 1;
    isOverlayOpenRef.current = false;
    isActiveSessionRef.current = false;
    isMicReadyRef.current = false;
    setIsMicReady(false);
    setExecutedIntent(null);
    dialogStateRef.current = INITIAL_VOICE_DIALOG_STATE;
    setDialogStage('root');
    setVolumeLevel(0);
    abortVoiceListening();
    void stopKitchenReply();
    setIsOpen(false);
    setStatus('idle');
    statusRef.current = 'idle';
    void KitchenHaptics.lightTap();
  }, [clearTimers]);

  return {
    isOpen,
    status,
    isMicReady,
    executedIntent,
    dialogStage,
    liveTranscript,
    volumeLevel,
    spokenResponse,
    errorMessage,
    suggestions,
    isRecognitionAvailable,
    openAndListen,
    stopAndAnalyze,
    submitManualTranscript,
    selectSuggestion,
    closeOverlay,
  };
}
