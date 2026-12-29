import {
  type VoiceAddEntityCategory,
  type VoiceEntitySnapshotLite,
  buildConfirmCreateOrEditPrompt,
  buildVoiceAddActionCandidate,
  classifyVoiceAddIntent,
  detectExplicitAddCategory,
  getVoiceAddGrammar,
} from '@/core/services/voice-add-classifier';
import {
  type GoalSnapshotContext,
  type GoalWorkflowStep,
  buildGoalWorkflowPlan,
  featureToSuggestion,
  getSectionSuggestions,
  searchFeaturesVector,
} from '@/core/services/voice-scenarios-catalog';
import type {
  ParsedVoiceCommand,
  VoiceGender,
  VoiceSaveMode,
  VoiceSectionId,
  VoiceSuggestionCandidate,
} from '@/core/services/voice-types';
import { cleanSpeechNoise, hasMeaningfulSpeech } from '@/core/services/voice-vector-engine';

export type VoiceDialogStage =
  | 'root'
  | 'retry_after_miss'
  | 'offer_variants'
  | 'ask_goal'
  | 'choose_section'
  | 'choose_crud'
  | 'choose_param'
  | 'clarify_add_category'
  | 'confirm_create_or_edit'
  | 'confirm_save_or_preview';

export interface VoiceDialogState {
  stage: VoiceDialogStage;
  missCount: number;
  selectedSection?: VoiceSectionId;
  selectedCrud?: 'create' | 'edit';
  pendingCandidate?: VoiceSuggestionCandidate;
  pendingGoalSteps?: GoalWorkflowStep[];
  pendingAddCategory?: VoiceAddEntityCategory;
  pendingAddSubject?: string;
  pendingAddMatchedName?: string;
}

export interface VoiceDialogStepOutput {
  nextState: VoiceDialogState;
  ttsMessage: string;
  shouldAutoListenAfterTts: boolean;
  suggestions: VoiceSuggestionCandidate[];
  executeCandidate?: VoiceSuggestionCandidate;
  isErrorBanner?: boolean;
  resolvedSaveMode?: VoiceSaveMode;
}

export const INITIAL_VOICE_DIALOG_STATE: VoiceDialogState = {
  stage: 'root',
  missCount: 0,
};

/**
 * Подбирает правильное окончание глагола по выбранному полу диктора.
 */
export function inflectByGender(gender: VoiceGender, maleForm: string, femaleForm: string): string {
  return gender === 'male' ? maleForm : femaleForm;
}

function isAffirmativeReply(cleaned: string): boolean {
  return /(?:^|\s)(?:да|давай|предложи|предлагай|ага|угу|конечно|можно|хорошо|покажи|ок|окей|ладно)(?=$|\s)/.test(
    cleaned,
  );
}

function isNegativeReply(cleaned: string): boolean {
  return /(?:^|\s)(?:нет|не\s+надо|не\s+нужно|отмена|стоп|хватит|позже)(?=$|\s)/.test(cleaned);
}

function detectSectionFromSpeech(cleaned: string): VoiceSectionId | null {
  if (/(?:десерт|торт|рецепт|калькулятор|выпечк|заготовк|сло[ий])/.test(cleaned)) return 'desserts';
  if (/(?:заказ|клиент|календар|смет|выдач)/.test(cleaned)) return 'orders';
  if (/(?:кладов|сырь|ингредиент|продукт|склад|цен)/.test(cleaned)) return 'pantry';
  if (/(?:настро|сбп|голос|экран)/.test(cleaned)) return 'settings';
  if (/(?:главн|сводк|прибыл)/.test(cleaned)) return 'home';
  return null;
}

function detectCrudFromSpeech(cleaned: string): 'create' | 'edit' | null {
  if (/(?:созда|нов|добав|с\s+нуля)/.test(cleaned)) return 'create';
  if (/(?:редакт|измен|помен|прав|обнов|пересчит|настро)/.test(cleaned)) return 'edit';
  return null;
}

function detectSaveModeFromSpeech(cleaned: string): VoiceSaveMode | null {
  if (/(?:провер|без\s+сохран|не\s+сохран|просто\s+заполн|черновик|посмотр)/.test(cleaned)) {
    return 'preview';
  }
  if (/(?:сохран|перезаполн|перезапи|в\s+основн)/.test(cleaned)) {
    return 'save';
  }
  return null;
}

function buildAddCategoryButtons(subjectQuery: string): VoiceSuggestionCandidate[] {
  const categories: { cat: VoiceAddEntityCategory; label: string; desc: string }[] = [
    { cat: 'subrecipe', label: 'Заготовка / полуфабрикат', desc: 'Крем, ганаш, бисквит, начинка' },
    { cat: 'pantry', label: 'Кладовая (сырьё)', desc: 'Ингредиенты и закупочные цены' },
    { cat: 'dessert', label: 'Десерт / торт', desc: 'Рецепт и расчёт себестоимости' },
    { cat: 'order', label: 'Заказ / смета', desc: 'Новый заказ клиента или смета' },
  ];

  return categories.map(({ cat, label, desc }, idx) => {
    const action = buildVoiceAddActionCandidate({ category: cat, mode: 'create', subjectQuery });
    return {
      ...action,
      confidence: 82 - idx * 2,
      label,
      description: desc,
      params: {
        dialogAddCategory: cat,
        dialogAddSubject: subjectQuery,
      },
    };
  });
}

function buildCreateOrEditButtons(
  category: VoiceAddEntityCategory,
  subjectQuery: string,
  matchedExistingName?: string,
): VoiceSuggestionCandidate[] {
  const editCandidate = buildVoiceAddActionCandidate({
    category,
    mode: 'edit',
    subjectQuery,
    matchedExistingName,
  });
  const createCandidate = buildVoiceAddActionCandidate({
    category,
    mode: 'create',
    subjectQuery,
    matchedExistingName,
  });

  return [
    {
      ...editCandidate,
      params: {
        ...editCandidate.params,
        dialogAddCategory: category,
        dialogAddCrud: 'edit',
        dialogAddSubject: subjectQuery,
        ...(matchedExistingName ? { dialogAddMatchedName: matchedExistingName } : {}),
      },
    },
    {
      ...createCandidate,
      params: {
        ...createCandidate.params,
        dialogAddCategory: category,
        dialogAddCrud: 'create',
        dialogAddSubject: subjectQuery,
        ...(matchedExistingName ? { dialogAddMatchedName: matchedExistingName } : {}),
      },
    },
  ];
}

function detectAddModeChoice(cleaned: string): 'create' | 'edit' | null {
  if (/(?:нов(?:ый|ое|ую)|созда|добав|с\s+нуля)/.test(cleaned)) return 'create';
  if (/(?:редакт|измен|существующ|кладов|баз|похож|правок|откро[йм]|эт[уо]|его)/.test(cleaned)) {
    return 'edit';
  }
  return null;
}

function buildSectionButtons(): VoiceSuggestionCandidate[] {
  return [
    {
      intent: 'NAVIGATE_CALCULATOR',
      confidence: 80,
      label: 'Раздел: Десерты и рецепты',
      description: 'Создание торта, заготовок, слоёв и пересчёт формы',
      icon: 'calculator',
      params: { dialogSection: 'desserts' },
    },
    {
      intent: 'NAVIGATE_ORDERS',
      confidence: 78,
      label: 'Раздел: Заказы и сметы',
      description: 'Новый заказ, заметка, выдача по весам, смета СБП',
      icon: 'scale',
      params: { dialogSection: 'orders' },
    },
    {
      intent: 'NAVIGATE_PANTRY',
      confidence: 76,
      label: 'Раздел: Кладовая сырья',
      description: 'Цены закупки, новое сырьё и пересчёт инфляции',
      icon: 'shopping-bag',
      params: { dialogSection: 'pantry' },
    },
  ];
}

function buildCrudButtons(section: VoiceSectionId): VoiceSuggestionCandidate[] {
  return [
    {
      intent:
        section === 'orders'
          ? 'CREATE_ORDER'
          : section === 'pantry'
            ? 'CREATE_PANTRY_ITEM'
            : 'CREATE_DESSERT',
      confidence: 85,
      label: 'Создание (добавить новое)',
      description: 'Открыть создание в выбранном разделе',
      icon: section === 'pantry' ? 'shopping-bag' : 'calculator',
      params: { dialogSection: section, dialogCrud: 'create' },
    },
    {
      intent:
        section === 'orders'
          ? 'NAVIGATE_ORDERS'
          : section === 'pantry'
            ? 'NAVIGATE_PANTRY'
            : 'NAVIGATE_CALCULATOR',
      confidence: 82,
      label: 'Редактирование (выбрать параметр)',
      description: 'Подберём точный параметр и откроем инструмент',
      icon: 'settings',
      params: { dialogSection: section, dialogCrud: 'edit' },
    },
  ];
}

function buildSaveOrPreviewButtons(
  pendingCandidate?: VoiceSuggestionCandidate,
): VoiceSuggestionCandidate[] {
  const base = pendingCandidate ?? {
    intent: 'NAVIGATE_CALCULATOR' as const,
    confidence: 85,
    label: 'Применить к расчёту',
    icon: 'calculator' as const,
    params: {},
  };

  return [
    {
      ...base,
      label: 'Просто заполнить поля для проверки',
      description: 'Без сохранения в основной рецепт — проверите цифры вручную',
      params: { ...base.params, voiceSaveMode: 'preview' },
    },
    {
      ...base,
      label: 'Перезаполнить с сохранением в основной рецепт',
      description: 'Сразу обновит рецепт и себестоимость в базе',
      params: { ...base.params, voiceSaveMode: 'save' },
    },
  ];
}

/**
 * Формирует шаг диалога с вопросом о сохранении в основной рецепт vs заполнении для проверки.
 */
export function askSaveOrPreviewDialogStep(
  pendingCandidate: VoiceSuggestionCandidate,
  selectedSection?: VoiceSectionId,
  pendingGoalSteps?: GoalWorkflowStep[],
): VoiceDialogStepOutput {
  return {
    nextState: {
      stage: 'confirm_save_or_preview',
      missCount: 0,
      selectedSection,
      pendingCandidate,
      pendingGoalSteps,
    },
    ttsMessage:
      'Перезаполнить поля с сохранением в основной рецепт или просто заполнить поля для проверки?',
    shouldAutoListenAfterTts: true,
    suggestions: buildSaveOrPreviewButtons(pendingCandidate),
  };
}

function getParamPromptForSection(section: VoiceSectionId): string {
  switch (section) {
    case 'desserts':
      return 'Какой именно параметр вы хотите отредактировать: вес и форму, слои и заготовки, вкус, упёк и влагу или маржу?';
    case 'orders':
      return 'Что именно изменить в заказе: заметку, готовность, выдать по весу, открыть смету или позвонить клиенту?';
    case 'pantry':
      return 'Какое сырьё обновить по цене или проверить подорожание?';
    default:
      return 'Какой параметр вы хотите изменить?';
  }
}

function handleGoalPhrase(
  rawText: string,
  state: VoiceDialogState,
  gender: VoiceGender,
  snapshot: GoalSnapshotContext,
): VoiceDialogStepOutput {
  const plan = buildGoalWorkflowPlan(rawText, snapshot);
  if (plan.steps.length === 0) {
    return {
      nextState: { ...state, stage: 'choose_section' },
      ttsMessage: `Я не до конца ${inflectByGender(gender, 'понял', 'поняла')} задачу. Какая вкладка интересует: Заказы, Десерты или Кладовая?`,
      shouldAutoListenAfterTts: true,
      suggestions: buildSectionButtons(),
    };
  }

  const firstCandidate = plan.steps[0].candidate;
  const stepButtons = plan.steps.map((step, idx) => ({
    ...step.candidate,
    label: `Шаг ${idx + 1}: ${step.candidate.label}`,
    description: step.reason,
  }));

  if (plan.needsSaveOrPreviewConfirm) {
    return {
      nextState: {
        stage: 'confirm_save_or_preview',
        missCount: 0,
        pendingCandidate: firstCandidate,
        pendingGoalSteps: plan.steps,
      },
      ttsMessage: `${plan.summarySpeech} Перезаполнить поля с сохранением в основной рецепт или просто заполнить поля для проверки?`,
      shouldAutoListenAfterTts: true,
      suggestions: buildSaveOrPreviewButtons(firstCandidate),
    };
  }

  return {
    nextState: INITIAL_VOICE_DIALOG_STATE,
    ttsMessage: plan.summarySpeech,
    shouldAutoListenAfterTts: false,
    suggestions: stepButtons,
    executeCandidate: firstCandidate,
  };
}

function buildAutoExecuteDialogStep(parsedCommand: ParsedVoiceCommand): VoiceDialogStepOutput {
  if (parsedCommand.requiresSaveConfirmation) {
    const candidate: VoiceSuggestionCandidate = {
      intent: parsedCommand.primaryIntent,
      confidence: parsedCommand.confidence,
      label: parsedCommand.suggestions[0]?.label ?? parsedCommand.ttsResponse,
      icon: parsedCommand.suggestions[0]?.icon ?? 'calculator',
      params: parsedCommand.params,
      requiresSaveConfirmation: true,
    };
    return {
      nextState: {
        stage: 'confirm_save_or_preview',
        missCount: 0,
        pendingCandidate: candidate,
      },
      ttsMessage:
        'Перезаполнить поля с сохранением в основной рецепт или просто заполнить поля для проверки?',
      shouldAutoListenAfterTts: true,
      suggestions: buildSaveOrPreviewButtons(candidate),
    };
  }

  return {
    nextState: INITIAL_VOICE_DIALOG_STATE,
    ttsMessage: parsedCommand.ttsResponse,
    shouldAutoListenAfterTts: false,
    suggestions: parsedCommand.suggestions,
    executeCandidate: {
      intent: parsedCommand.primaryIntent,
      confidence: parsedCommand.confidence,
      label: parsedCommand.suggestions[0]?.label ?? parsedCommand.ttsResponse,
      icon: parsedCommand.suggestions[0]?.icon ?? 'calculator',
      params: {
        ...parsedCommand.params,
        ...(parsedCommand.ttsResponse && !parsedCommand.params.voiceTtsReply
          ? { voiceTtsReply: parsedCommand.ttsResponse }
          : {}),
      },
    },
  };
}

/**
 * Чистый конечный автомат многошагового диалога голосового помощника (VF-013).
 * Обрабатывает прямые команды, сбои (1-й «повторить» -> 2-й «варианты / какой результат»),
 * навигацию Вкладка -> Создание/Редактирование -> Параметр и подтверждение сохранения рецепта.
 */
export function stepVoiceDialog(params: {
  state: VoiceDialogState;
  rawTranscript: string;
  parsedCommand: ParsedVoiceCommand | null;
  gender: VoiceGender;
  goalSnapshot?: GoalSnapshotContext & Partial<VoiceEntitySnapshotLite>;
}): VoiceDialogStepOutput {
  const {
    state,
    rawTranscript,
    parsedCommand,
    gender,
    goalSnapshot = { pantryNames: [], subRecipeNames: [], dessertNames: [], orderClientNames: [] },
  } = params;

  const fullSnapshot: VoiceEntitySnapshotLite = {
    pantryNames: goalSnapshot.pantryNames,
    subRecipeNames: goalSnapshot.subRecipeNames,
    dessertNames: goalSnapshot.dessertNames ?? [],
    orderClientNames: goalSnapshot.orderClientNames ?? [],
  };

  const cleaned = cleanSpeechNoise(rawTranscript);
  const meaningful = hasMeaningfulSpeech(rawTranscript);

  // 0.1. Если уточняем категорию после фразы «Добавь / Внеси X»
  if (state.stage === 'clarify_add_category') {
    if (isNegativeReply(cleaned)) {
      return {
        nextState: INITIAL_VOICE_DIALOG_STATE,
        ttsMessage: 'Хорошо, если понадоблюсь — нажмите на микрофон',
        shouldAutoListenAfterTts: false,
        suggestions: [],
      };
    }

    if (parsedCommand?.shouldAutoExecute) {
      return buildAutoExecuteDialogStep(parsedCommand);
    }

    const subject = state.pendingAddSubject ?? '';
    const explicitCat = detectExplicitAddCategory(cleaned);
    const resolvedCategory =
      explicitCat ??
      classifyVoiceAddIntent(`добавь ${rawTranscript}`, fullSnapshot).category ??
      null;

    if (resolvedCategory) {
      const dbRecheck = subject
        ? classifyVoiceAddIntent(
            `добавь ${getVoiceAddGrammar(resolvedCategory).nounAcc} ${subject}`,
            fullSnapshot,
          )
        : undefined;
      const matchedName = dbRecheck?.matchedExistingName;
      return {
        nextState: {
          stage: 'confirm_create_or_edit',
          missCount: 0,
          pendingAddCategory: resolvedCategory,
          pendingAddSubject: subject,
          pendingAddMatchedName: matchedName,
        },
        ttsMessage: buildConfirmCreateOrEditPrompt(resolvedCategory, subject, matchedName),
        shouldAutoListenAfterTts: true,
        suggestions: buildCreateOrEditButtons(resolvedCategory, subject, matchedName),
      };
    }

    const subjectHint = subject ? ` «${subject}»` : '';
    return {
      nextState: state,
      ttsMessage: `К какому разделу отнести${subjectHint}: Заготовка, Кладовая, Десерт или Заказ?`,
      shouldAutoListenAfterTts: true,
      suggestions: buildAddCategoryButtons(subject),
    };
  }

  // 0.2. Подтверждение: «Будем редактировать или создаём новый / новое / новую ...?»
  if (state.stage === 'confirm_create_or_edit' && state.pendingAddCategory) {
    if (isNegativeReply(cleaned)) {
      return {
        nextState: INITIAL_VOICE_DIALOG_STATE,
        ttsMessage: 'Хорошо, отменяю добавление',
        shouldAutoListenAfterTts: false,
        suggestions: [],
      };
    }

    const chosenMode = detectAddModeChoice(cleaned);
    const category = state.pendingAddCategory;
    const subject = state.pendingAddSubject ?? '';
    const matchedName = state.pendingAddMatchedName;

    if (chosenMode === 'create') {
      const candidate = buildVoiceAddActionCandidate({
        category,
        mode: 'create',
        subjectQuery: subject,
        matchedExistingName: matchedName,
      });
      const ack = String(candidate.params.voiceTtsReply ?? 'Перехожу к созданию');
      return {
        nextState: INITIAL_VOICE_DIALOG_STATE,
        ttsMessage: ack,
        shouldAutoListenAfterTts: false,
        suggestions: [candidate],
        executeCandidate: candidate,
      };
    }

    if (chosenMode === 'edit') {
      const candidate = buildVoiceAddActionCandidate({
        category,
        mode: 'edit',
        subjectQuery: subject,
        matchedExistingName: matchedName,
      });
      const ack = String(candidate.params.voiceTtsReply ?? 'Открываю редактирование');

      if (candidate.requiresSaveConfirmation) {
        return {
          nextState: {
            stage: 'confirm_save_or_preview',
            missCount: 0,
            selectedSection: getVoiceAddGrammar(category).sectionId,
            pendingCandidate: candidate,
          },
          ttsMessage: `${ack}. Перезаполнить поля с сохранением в основной рецепт или просто заполнить поля для проверки?`,
          shouldAutoListenAfterTts: true,
          suggestions: buildSaveOrPreviewButtons(candidate),
        };
      }

      return {
        nextState: INITIAL_VOICE_DIALOG_STATE,
        ttsMessage: ack,
        shouldAutoListenAfterTts: false,
        suggestions: [candidate],
        executeCandidate: candidate,
      };
    }

    if (parsedCommand?.shouldAutoExecute) {
      return buildAutoExecuteDialogStep(parsedCommand);
    }

    return {
      nextState: state,
      ttsMessage: buildConfirmCreateOrEditPrompt(category, subject, matchedName),
      shouldAutoListenAfterTts: true,
      suggestions: buildCreateOrEditButtons(category, subject, matchedName),
    };
  }

  // 0. Если пользователь в диалоге подтверждения сохранения/проверки
  if (state.stage === 'confirm_save_or_preview') {
    const saveMode = detectSaveModeFromSpeech(cleaned);
    if (saveMode && state.pendingCandidate) {
      const updatedCandidate: VoiceSuggestionCandidate = {
        ...state.pendingCandidate,
        params: {
          ...state.pendingCandidate.params,
          voiceSaveMode: saveMode,
        },
      };
      const stepList = state.pendingGoalSteps?.map((s, idx) => ({
        ...s.candidate,
        label: `Шаг ${idx + 1}: ${s.candidate.label}`,
        description: s.reason,
        params: { ...s.candidate.params, voiceSaveMode: saveMode },
      }));

      return {
        nextState: INITIAL_VOICE_DIALOG_STATE,
        ttsMessage:
          saveMode === 'preview'
            ? 'Заполняю поля только для проверки без сохранения в основной рецепт'
            : `${inflectByGender(gender, 'Перезаполнил', 'Перезаполнила')} с сохранением в основной рецепт`,
        shouldAutoListenAfterTts: false,
        suggestions: stepList ?? [updatedCandidate],
        executeCandidate: updatedCandidate,
        resolvedSaveMode: saveMode,
      };
    }

    if (isNegativeReply(cleaned)) {
      return {
        nextState: INITIAL_VOICE_DIALOG_STATE,
        ttsMessage: 'Хорошо, оставляю рецепт без изменений',
        shouldAutoListenAfterTts: false,
        suggestions: [],
      };
    }

    if (parsedCommand?.shouldAutoExecute) {
      return buildAutoExecuteDialogStep(parsedCommand);
    }

    return {
      nextState: state,
      ttsMessage:
        'Уточните: сохранить изменения в основной рецепт или просто заполнить поля для проверки?',
      shouldAutoListenAfterTts: true,
      suggestions: buildSaveOrPreviewButtons(state.pendingCandidate),
    };
  }

  // 1. Ветка выбора раздела (Заказы, Десерты, Кладовая)
  if (state.stage === 'choose_section') {
    const section = detectSectionFromSpeech(cleaned);
    const maybeCrud = detectCrudFromSpeech(cleaned);
    if (section && (section === 'home' || section === 'settings')) {
      const suggestions = getSectionSuggestions(section);
      return {
        nextState: INITIAL_VOICE_DIALOG_STATE,
        ttsMessage: `Открываю раздел ${section === 'settings' ? 'Настройки' : 'Главная'}`,
        shouldAutoListenAfterTts: false,
        suggestions,
        executeCandidate: suggestions[0],
      };
    }

    if (section) {
      if (maybeCrud === 'create') {
        const createOpts = getSectionSuggestions(section, 'create');
        return {
          nextState: INITIAL_VOICE_DIALOG_STATE,
          ttsMessage: 'Открываю создание',
          shouldAutoListenAfterTts: false,
          suggestions: createOpts,
          executeCandidate: createOpts.length === 1 ? createOpts[0] : undefined,
        };
      }
      if (maybeCrud === 'edit') {
        return {
          nextState: {
            stage: 'choose_param',
            missCount: 0,
            selectedSection: section,
            selectedCrud: 'edit',
          },
          ttsMessage: getParamPromptForSection(section),
          shouldAutoListenAfterTts: true,
          suggestions: getSectionSuggestions(section, 'edit'),
        };
      }

      return {
        nextState: { stage: 'choose_crud', missCount: 0, selectedSection: section },
        ttsMessage: 'Вас интересует создание или редактирование?',
        shouldAutoListenAfterTts: true,
        suggestions: buildCrudButtons(section),
      };
    }

    if (isNegativeReply(cleaned)) {
      return {
        nextState: INITIAL_VOICE_DIALOG_STATE,
        ttsMessage: 'Хорошо, отменяю',
        shouldAutoListenAfterTts: false,
        suggestions: [],
      };
    }

    if (isNegativeReply(cleaned)) {
      return {
        nextState: INITIAL_VOICE_DIALOG_STATE,
        ttsMessage: 'Хорошо, отменяю',
        shouldAutoListenAfterTts: false,
        suggestions: [],
      };
    }

    if (parsedCommand?.shouldAutoExecute) {
      return buildAutoExecuteDialogStep(parsedCommand);
    }

    return {
      nextState: state,
      ttsMessage: 'Подскажите раздел: Заказы, Десерты или Кладовая?',
      shouldAutoListenAfterTts: true,
      suggestions: buildSectionButtons(),
    };
  }

  // 2. Ветка Создание или Редактирование
  if (state.stage === 'choose_crud' && state.selectedSection) {
    const crud = detectCrudFromSpeech(cleaned);
    if (crud === 'create') {
      const createOpts = getSectionSuggestions(state.selectedSection, 'create');
      return {
        nextState: INITIAL_VOICE_DIALOG_STATE,
        ttsMessage:
          createOpts.length === 1
            ? 'Открываю форму создания'
            : 'Выберите, что создать: новый десерт или заготовку',
        shouldAutoListenAfterTts: createOpts.length > 1,
        suggestions: createOpts,
        executeCandidate: createOpts.length === 1 ? createOpts[0] : undefined,
      };
    }

    if (crud === 'edit') {
      return {
        nextState: {
          stage: 'choose_param',
          missCount: 0,
          selectedSection: state.selectedSection,
          selectedCrud: 'edit',
        },
        ttsMessage: getParamPromptForSection(state.selectedSection),
        shouldAutoListenAfterTts: true,
        suggestions: getSectionSuggestions(state.selectedSection, 'edit'),
      };
    }

    if (isNegativeReply(cleaned)) {
      return {
        nextState: INITIAL_VOICE_DIALOG_STATE,
        ttsMessage: 'Хорошо, отменяю',
        shouldAutoListenAfterTts: false,
        suggestions: [],
      };
    }

    if (parsedCommand?.shouldAutoExecute) {
      return buildAutoExecuteDialogStep(parsedCommand);
    }

    return {
      nextState: state,
      ttsMessage: 'Скажите: создание или редактирование?',
      shouldAutoListenAfterTts: true,
      suggestions: buildCrudButtons(state.selectedSection),
    };
  }

  // 3. Ветка выбора конкретного параметра по ключам + векторный поиск
  if (state.stage === 'choose_param' && state.selectedSection) {
    const vectorHits = searchFeaturesVector(cleaned, {
      section: state.selectedSection,
      crudMode: 'edit',
      limit: 3,
    });

    if (vectorHits.length > 0 && vectorHits[0].score >= 0.16) {
      const best = vectorHits[0].feature;
      const candidate = featureToSuggestion(best, 90);
      if (best.requiresSaveConfirmation) {
        return {
          nextState: {
            stage: 'confirm_save_or_preview',
            missCount: 0,
            selectedSection: state.selectedSection,
            selectedCrud: 'edit',
            pendingCandidate: candidate,
          },
          ttsMessage:
            'Перезаполнить поля с сохранением в основной рецепт или просто заполнить поля для проверки?',
          shouldAutoListenAfterTts: true,
          suggestions: buildSaveOrPreviewButtons(candidate),
        };
      }

      return {
        nextState: INITIAL_VOICE_DIALOG_STATE,
        ttsMessage: `Открываю: ${best.label.toLowerCase()}`,
        shouldAutoListenAfterTts: false,
        suggestions: [candidate],
        executeCandidate: candidate,
      };
    }

    // Если фраза сложная/составная (например «увеличить вес и поменять слои») — передаём в Сценарий 5
    if (meaningful && cleaned.split(/\s+/).length >= 3) {
      return handleGoalPhrase(rawTranscript, state, gender, goalSnapshot);
    }

    if (isNegativeReply(cleaned)) {
      return {
        nextState: INITIAL_VOICE_DIALOG_STATE,
        ttsMessage: 'Хорошо, отменяю',
        shouldAutoListenAfterTts: false,
        suggestions: [],
      };
    }

    if (parsedCommand?.shouldAutoExecute) {
      return buildAutoExecuteDialogStep(parsedCommand);
    }

    return {
      nextState: state,
      ttsMessage: getParamPromptForSection(state.selectedSection),
      shouldAutoListenAfterTts: true,
      suggestions: getSectionSuggestions(state.selectedSection, 'edit'),
    };
  }

  // 4. Ветка Вариант 1 («Предложить вам варианты?») и Вариант 2 («Какой результат должен быть?»)
  if (state.stage === 'offer_variants') {
    if (isAffirmativeReply(cleaned)) {
      return {
        nextState: { stage: 'choose_section', missCount: 0 },
        ttsMessage: 'Какая вкладка интересует: Заказы, Десерты или Кладовая?',
        shouldAutoListenAfterTts: true,
        suggestions: buildSectionButtons(),
      };
    }
    if (isNegativeReply(cleaned)) {
      return {
        nextState: INITIAL_VOICE_DIALOG_STATE,
        ttsMessage: 'Хорошо, если понадоблюсь — нажмите на микрофон',
        shouldAutoListenAfterTts: false,
        suggestions: [],
      };
    }
    if (parsedCommand?.shouldAutoExecute) {
      return buildAutoExecuteDialogStep(parsedCommand);
    }
    if (meaningful) {
      return handleGoalPhrase(rawTranscript, state, gender, goalSnapshot);
    }
  }

  if (state.stage === 'ask_goal') {
    if (isNegativeReply(cleaned)) {
      return {
        nextState: INITIAL_VOICE_DIALOG_STATE,
        ttsMessage: 'Хорошо, если понадоблюсь — нажмите на микрофон',
        shouldAutoListenAfterTts: false,
        suggestions: [],
      };
    }
    if (/(?:вариант|вкладк|предлож)/.test(cleaned) || isAffirmativeReply(cleaned)) {
      return {
        nextState: { stage: 'choose_section', missCount: 0 },
        ttsMessage: 'Какая вкладка интересует: Заказы, Десерты или Кладовая?',
        shouldAutoListenAfterTts: true,
        suggestions: buildSectionButtons(),
      };
    }
    if (parsedCommand?.shouldAutoExecute) {
      return buildAutoExecuteDialogStep(parsedCommand);
    }
    if (meaningful) {
      return handleGoalPhrase(rawTranscript, state, gender, goalSnapshot);
    }
  }

  // 5. Корневой или повторный проход: быстрые точные команды vs триггер «Добавь / Внеси X»
  const isGenericCreateIntent =
    parsedCommand?.primaryIntent === 'CREATE_DESSERT' ||
    parsedCommand?.primaryIntent === 'CREATE_SUBRECIPE' ||
    parsedCommand?.primaryIntent === 'CREATE_PANTRY_ITEM' ||
    parsedCommand?.primaryIntent === 'CREATE_ORDER';

  const isOrderNoteCandidate = parsedCommand?.primaryIntent === 'DICTATE_ORDER_NOTE';
  const addClassification = classifyVoiceAddIntent(rawTranscript, fullSnapshot);
  const shouldInterceptAsAddDialog =
    addClassification.isAddTrigger &&
    !isOrderNoteCandidate &&
    (!parsedCommand?.shouldAutoExecute || isGenericCreateIntent);

  if (shouldInterceptAsAddDialog) {
    if (!addClassification.category) {
      const subjectHint = addClassification.subjectQuery
        ? ` «${addClassification.subjectQuery}»`
        : '';
      return {
        nextState: {
          stage: 'clarify_add_category',
          missCount: 0,
          pendingAddSubject: addClassification.subjectQuery,
        },
        ttsMessage: `К какому разделу отнести${subjectHint}: Заготовка, Кладовая, Десерт или Заказ?`,
        shouldAutoListenAfterTts: true,
        suggestions: buildAddCategoryButtons(addClassification.subjectQuery),
      };
    }

    return {
      nextState: {
        stage: 'confirm_create_or_edit',
        missCount: 0,
        pendingAddCategory: addClassification.category,
        pendingAddSubject: addClassification.subjectQuery,
        pendingAddMatchedName: addClassification.matchedExistingName,
      },
      ttsMessage: buildConfirmCreateOrEditPrompt(
        addClassification.category,
        addClassification.subjectQuery,
        addClassification.matchedExistingName,
      ),
      shouldAutoListenAfterTts: true,
      suggestions: buildCreateOrEditButtons(
        addClassification.category,
        addClassification.subjectQuery,
        addClassification.matchedExistingName,
      ),
    };
  }

  if (parsedCommand?.shouldAutoExecute) {
    return buildAutoExecuteDialogStep(parsedCommand);
  }

  // Если фраза сложная составная с двумя действиями («Нужно торт сделать больше и поменять слои») -> сразу Сценарий 5
  const wordCount = cleaned ? cleaned.split(/\s+/).length : 0;
  if (meaningful && wordCount >= 4) {
    const plan = buildGoalWorkflowPlan(rawTranscript, goalSnapshot);
    if (plan.steps.length >= 2) {
      return handleGoalPhrase(rawTranscript, state, gender, goalSnapshot);
    }
  }

  // 6. Алгоритмическая обработка непонятой / неуслышанной речи (Сбой 1 -> Сбой 2)
  const nextMissCount = state.missCount + 1;
  if (nextMissCount <= 1) {
    return {
      nextState: { stage: 'retry_after_miss', missCount: 1 },
      ttsMessage: `Я не ${inflectByGender(gender, 'понял', 'поняла')} фразу, можете повторить?`,
      shouldAutoListenAfterTts: true,
      suggestions: parsedCommand?.suggestions ?? buildSectionButtons(),
      isErrorBanner: !meaningful,
    };
  }

  // 2-й и последующие сбои: разветвляем Вариант 1 (тишина/шум) vs Вариант 2 (слова есть, но цель неясна)
  // После 3+ сбоев подряд отключаем авто-перезапуск микрофона, чтобы избежать бесконечного цикла.
  const canAutoListen = nextMissCount < 3;

  if (!meaningful) {
    return {
      nextState: { stage: 'offer_variants', missCount: nextMissCount },
      ttsMessage: canAutoListen
        ? `Я не ${inflectByGender(gender, 'смог', 'смогла')} распознать фразу. Предложить вам варианты?`
        : 'Выберите подходящий раздел кнопкой ниже или нажмите на микрофон снова.',
      shouldAutoListenAfterTts: canAutoListen,
      suggestions: [
        {
          intent: 'NAVIGATE_HOME',
          confidence: 70,
          label: 'Да, выбрать вкладку (Заказы / Десерты / Кладовая)',
          icon: 'home',
          params: { dialogAction: 'show_sections' },
        },
        ...buildSectionButtons().slice(0, 2),
      ],
      isErrorBanner: true,
    };
  }

  return {
    nextState: { stage: 'ask_goal', missCount: nextMissCount },
    ttsMessage: canAutoListen
      ? 'Какой результат должен быть?'
      : 'Выберите действие из списка ниже или нажмите на микрофон снова.',
    shouldAutoListenAfterTts: canAutoListen,
    suggestions: parsedCommand?.suggestions.length
      ? parsedCommand.suggestions
      : buildSectionButtons(),
  };
}
