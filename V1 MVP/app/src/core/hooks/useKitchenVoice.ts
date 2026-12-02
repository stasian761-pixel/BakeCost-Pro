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
 * Контекстный хук голосового помощника кондитера (VF-013).
 * Объединяет нативное распознавание речи, алгоритмический NLU-парсер,
 * смысловой фоллбэк с крупными кнопками-вариантами и офлайн озвучку.
 */
export function useKitchenVoice(): UseKitchenVoiceReturn {
  const router = useRouter();
  const [isOpen, setIsOpen] = useState(false);
  const [status, setStatus] = useState<KitchenVoiceStatus>('idle');
  const [liveTranscript, setLiveTranscript] = useState('');
  const [spokenResponse, setSpokenResponse] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [suggestions, setSuggestions] = useState<VoiceSuggestionCandidate[]>([]);
  const [isRecognitionAvailable, setIsRecognitionAvailable] = useState(true);

  const knownClientsRef = useRef<string[]>([]);
  const isActiveSessionRef = useRef(false);
  const autoCloseTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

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
      setLiveTranscript(cleanText);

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
    setErrorMessage(null);
  });

  useSpeechRecognitionEvent('result', (event) => {
    if (!isActiveSessionRef.current) return;
    const transcript = event.results[0]?.transcript ?? '';
    if (transcript) {
      setLiveTranscript(transcript);
    }
    if (event.isFinal && transcript) {
      isActiveSessionRef.current = false;
      void processTranscript(transcript);
    }
  });

  useSpeechRecognitionEvent('error', (event) => {
    if (!isActiveSessionRef.current) return;
    isActiveSessionRef.current = false;
    setStatus('error');
    const isPermissionError = event.error === 'not-allowed';
    setErrorMessage(
      isPermissionError
        ? 'Нет доступа к микрофону. Включите разрешение в настройках или введите команду ниже.'
        : 'Шумно на кухне или речь не распознана. Повторите или выберите команду:',
    );
    setSuggestions(parseKitchenVoiceCommand('').suggestions);
    void KitchenHaptics.warning();
  });

  useSpeechRecognitionEvent('end', () => {
    if (isActiveSessionRef.current && status === 'listening') {
      isActiveSessionRef.current = false;
      if (liveTranscript.trim()) {
        void processTranscript(liveTranscript);
      } else {
        setStatus('suggesting');
        setSuggestions(parseKitchenVoiceCommand('').suggestions);
      }
    }
  });

  const openAndListen = useCallback(async () => {
    clearAutoCloseTimer();
    void KitchenHaptics.tap();
    setIsOpen(true);
    setLiveTranscript('');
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
      await startVoiceListening();
    } catch {
      isActiveSessionRef.current = false;
      setStatus('error');
      setErrorMessage('Не удалось запустить микрофон. Введите фразу вручную:');
      setSuggestions(parseKitchenVoiceCommand('').suggestions);
    }
  }, [clearAutoCloseTimer]);

  const stopAndAnalyze = useCallback(() => {
    void KitchenHaptics.lightTap();
    stopVoiceListening();
    if (liveTranscript.trim()) {
      isActiveSessionRef.current = false;
      void processTranscript(liveTranscript);
    }
  }, [liveTranscript, processTranscript]);

  const submitManualTranscript = useCallback(
    async (text: string) => {
      clearAutoCloseTimer();
      isActiveSessionRef.current = false;
      stopVoiceListening();
      await processTranscript(text);
    },
    [processTranscript, clearAutoCloseTimer],
  );

  const selectSuggestion = useCallback(
    async (candidate: VoiceSuggestionCandidate) => {
      clearAutoCloseTimer();
      isActiveSessionRef.current = false;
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
