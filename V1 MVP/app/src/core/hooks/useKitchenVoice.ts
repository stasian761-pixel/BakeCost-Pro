import { KitchenHaptics } from '@/core/services/kitchen-haptics';
import {
  abortVoiceListening,
  executeParsedVoiceAction,
  isSpeechRecognitionSupported,
  requestVoicePermissions,
  speakKitchenReply,
  startVoiceListening,
  stopKitchenReply,
  stopVoiceListening,
} from '@/core/services/kitchen-voice-service';
import {
  type VoiceSuggestionCandidate,
  parseKitchenVoiceCommand,
} from '@/core/services/voice-command-parser';
import { getClientNamesForVoiceContext } from '@/core/services/voice-semantic-search';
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

/**
 * Выбирает наиболее подходящую по смыслу альтернативу среди вариантов распознавания речи.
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
 * Контекстный хук голосового помощника кондитера (VF-013).
 * Объединяет нативное распознавание речи, выбор лучшей из 3 альтернатив,
 * защиту от потери промежуточного текста при таймауте и офлайн озвучку.
 */
export function useKitchenVoice(): UseKitchenVoiceReturn {
  const router = useRouter();
  const [isOpen, setIsOpen] = useState(false);
  const [status, setStatus] = useState<KitchenVoiceStatus>('idle');
  const [liveTranscript, setLiveTranscript] = useState('');
  const [volumeLevel, setVolumeLevel] = useState(0);
  const [spokenResponse, setSpokenResponse] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [suggestions, setSuggestions] = useState<VoiceSuggestionCandidate[]>([]);
  const [isRecognitionAvailable, setIsRecognitionAvailable] = useState(true);

  const knownClientsRef = useRef<string[]>([]);
  const isActiveSessionRef = useRef(false);
  const latestTranscriptRef = useRef('');
  const latestAlternativesRef = useRef<string[]>([]);
  const statusRef = useRef<KitchenVoiceStatus>('idle');
  const autoCloseTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    statusRef.current = status;
  }, [status]);

  useEffect(() => {
    void isSpeechRecognitionSupported().then(setIsRecognitionAvailable);
    return () => {
      if (autoCloseTimerRef.current) {
        clearTimeout(autoCloseTimerRef.current);
      }
    };
  }, []);

  const clearAutoCloseTimer = useCallback(() => {
    if (autoCloseTimerRef.current) {
      clearTimeout(autoCloseTimerRef.current);
      autoCloseTimerRef.current = null;
    }
  }, []);

  const processTranscript = useCallback(
    async (transcriptText: string) => {
      const cleanText = transcriptText.trim();
      if (!cleanText) {
        setStatus('error');
        setErrorMessage('Не удалось расслышать речь. Попробуйте ещё раз или выберите действие:');
        setSuggestions(parseKitchenVoiceCommand('').suggestions);
        void KitchenHaptics.warning();
        return;
      }

      setStatus('processing');
      setErrorMessage(null);
      setLiveTranscript(cleanText);
      latestTranscriptRef.current = cleanText;

      if (knownClientsRef.current.length === 0) {
        knownClientsRef.current = await getClientNamesForVoiceContext();
      }

      const parsed = parseKitchenVoiceCommand(cleanText, {
        knownClientNames: knownClientsRef.current,
      });

      setSuggestions(parsed.suggestions);

      if (parsed.shouldAutoExecute) {
        const execResult = await executeParsedVoiceAction(parsed, router, { speak: true });
        setSpokenResponse(execResult.spokenMessage);
        setStatus('executed');

        clearAutoCloseTimer();
        autoCloseTimerRef.current = setTimeout(() => {
          setIsOpen(false);
          setStatus('idle');
        }, 1600);
      } else {
        setStatus('suggesting');
        setSpokenResponse(parsed.ttsResponse);
        void KitchenHaptics.warning();
        await speakKitchenReply(parsed.ttsResponse);
      }
    },
    [router, clearAutoCloseTimer],
  );

  useSpeechRecognitionEvent('start', () => {
    if (!isActiveSessionRef.current) return;
    setStatus('listening');
    statusRef.current = 'listening';
    setErrorMessage(null);
  });

  useSpeechRecognitionEvent('volumechange', (event) => {
    if (!isActiveSessionRef.current) return;
    const normalizedVolume = Math.min(1, Math.max(0, (event.value + 2) / 12));
    setVolumeLevel(normalizedVolume);
  });

  useSpeechRecognitionEvent('result', (event) => {
    if (!isActiveSessionRef.current) return;
    const rawAlternatives = event.results
      .map((item) => item?.transcript ?? '')
      .filter((t) => t.trim().length > 0);

    const bestTranscript =
      rawAlternatives.length > 0
        ? selectBestRecognizedTranscript(rawAlternatives, knownClientsRef.current)
        : '';

    if (bestTranscript) {
      latestAlternativesRef.current = rawAlternatives;
      latestTranscriptRef.current = bestTranscript;
      setLiveTranscript(bestTranscript);
    }

    if (event.isFinal && bestTranscript) {
      isActiveSessionRef.current = false;
      setVolumeLevel(0);
      void processTranscript(bestTranscript);
    }
  });

  useSpeechRecognitionEvent('error', (event) => {
    if (!isActiveSessionRef.current) return;
    isActiveSessionRef.current = false;
    setVolumeLevel(0);

    // Если до таймаута тишины слова уже успели распознаться в interim — не теряем их!
    const rescuedTranscript = latestTranscriptRef.current.trim();
    if (rescuedTranscript && event.error !== 'not-allowed') {
      void processTranscript(rescuedTranscript);
      return;
    }

    setStatus('error');
    statusRef.current = 'error';
    const isPermissionError = event.error === 'not-allowed';
    setErrorMessage(
      isPermissionError
        ? 'Нет доступа к микрофону. Включите разрешение в настройках или введите команду ниже.'
        : 'Не расслышал слова — говорите чуть ближе к микрофону или подправьте текст в поле ниже:',
    );
    setSuggestions(parseKitchenVoiceCommand('').suggestions);
    void KitchenHaptics.warning();
  });

  useSpeechRecognitionEvent('end', () => {
    setVolumeLevel(0);
    if (isActiveSessionRef.current && statusRef.current === 'listening') {
      isActiveSessionRef.current = false;
      const captured = latestTranscriptRef.current.trim();
      if (captured) {
        void processTranscript(captured);
      } else {
        setStatus('suggesting');
        statusRef.current = 'suggesting';
        setSuggestions(parseKitchenVoiceCommand('').suggestions);
      }
    }
  });

  const openAndListen = useCallback(async () => {
    clearAutoCloseTimer();
    void KitchenHaptics.tap();
    setIsOpen(true);
    setLiveTranscript('');
    latestTranscriptRef.current = '';
    latestAlternativesRef.current = [];
    setVolumeLevel(0);
    setSpokenResponse(null);
    setErrorMessage(null);
    setSuggestions([]);

    knownClientsRef.current = await getClientNamesForVoiceContext();

    const available = await isSpeechRecognitionSupported();
    setIsRecognitionAvailable(available);

    if (!available) {
      setStatus('suggesting');
      setErrorMessage(
        'На этом устройстве не найден системный голосовой ввод (Google Speech Services). Введите фразу текстом ниже или выберите команду:',
      );
      setSuggestions(parseKitchenVoiceCommand('').suggestions);
      return;
    }

    const granted = await requestVoicePermissions();
    if (!granted) {
      setStatus('error');
      setErrorMessage(
        'Разрешите доступ к микрофону в настройках устройства или введите команду текстом:',
      );
      setSuggestions(parseKitchenVoiceCommand('').suggestions);
      void KitchenHaptics.warning();
      return;
    }

    try {
      isActiveSessionRef.current = true;
      setStatus('listening');
      statusRef.current = 'listening';
      await startVoiceListening();
    } catch {
      isActiveSessionRef.current = false;
      setStatus('error');
      statusRef.current = 'error';
      setErrorMessage('Не удалось запустить микрофон. Введите фразу вручную:');
      setSuggestions(parseKitchenVoiceCommand('').suggestions);
    }
  }, [clearAutoCloseTimer]);

  const stopAndAnalyze = useCallback(() => {
    void KitchenHaptics.lightTap();
    setVolumeLevel(0);
    stopVoiceListening();
    const captured = (latestTranscriptRef.current || liveTranscript).trim();
    if (captured) {
      isActiveSessionRef.current = false;
      void processTranscript(captured);
    }
  }, [liveTranscript, processTranscript]);

  const submitManualTranscript = useCallback(
    async (text: string) => {
      clearAutoCloseTimer();
      isActiveSessionRef.current = false;
      setVolumeLevel(0);
      stopVoiceListening();
      await processTranscript(text);
    },
    [processTranscript, clearAutoCloseTimer],
  );

  const selectSuggestion = useCallback(
    async (candidate: VoiceSuggestionCandidate) => {
      clearAutoCloseTimer();
      isActiveSessionRef.current = false;
      setVolumeLevel(0);
      void KitchenHaptics.tap();
      const execResult = await executeParsedVoiceAction(candidate, router, { speak: true });
      setSpokenResponse(execResult.spokenMessage);
      setStatus('executed');

      autoCloseTimerRef.current = setTimeout(() => {
        setIsOpen(false);
        setStatus('idle');
      }, 1200);
    },
    [router, clearAutoCloseTimer],
  );

  const closeOverlay = useCallback(() => {
    clearAutoCloseTimer();
    isActiveSessionRef.current = false;
    setVolumeLevel(0);
    abortVoiceListening();
    void stopKitchenReply();
    setIsOpen(false);
    setStatus('idle');
    void KitchenHaptics.lightTap();
  }, [clearAutoCloseTimer]);

  return {
    isOpen,
    status,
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
