export type VoiceSectionId = 'desserts' | 'orders' | 'pantry' | 'settings' | 'home';

export type VoiceSaveMode = 'preview' | 'save';

export type VoiceGender = 'female' | 'male';

export type VoiceIntentType =
  | 'NAVIGATE_HOME'
  | 'NAVIGATE_PANTRY'
  | 'NAVIGATE_CALCULATOR'
  | 'NAVIGATE_PAN_RESCALE'
  | 'NAVIGATE_ORDERS'
  | 'NAVIGATE_CALENDAR'
  | 'NAVIGATE_SETTINGS'
  | 'CREATE_DESSERT'
  | 'CREATE_SUBRECIPE'
  | 'EDIT_LAYERS'
  | 'EDIT_FLAVOR'
  | 'CREATE_ORDER'
  | 'OPEN_ORDER_HANDOVER'
  | 'OPEN_ORDER_QUOTE'
  | 'CREATE_PANTRY_ITEM'
  | 'SCALE_DIAMETER'
  | 'SCALE_RECTANGLE'
  | 'SET_LOSS_PRESET'
  | 'SET_PACKAGING'
  | 'SET_MARGIN'
  | 'QUERY_PRICE'
  | 'QUERY_INFLATION'
  | 'QUERY_TODAY_ORDERS'
  | 'QUERY_DASHBOARD_SUMMARY'
  | 'CALL_CLIENT'
  | 'WHATSAPP_CLIENT'
  | 'RECORD_WEIGHT'
  | 'MARK_ORDER_READY'
  | 'ORAL_KITCHEN_MATH'
  | 'DICTATE_ORDER_NOTE'
  | 'TOGGLE_KITCHEN_GUARD'
  | 'SET_VOICE_GENDER'
  | 'UNKNOWN_SUGGEST';

export type VoiceActionIcon =
  | 'ruler'
  | 'scale'
  | 'shopping-bag'
  | 'calculator'
  | 'calendar'
  | 'phone'
  | 'message'
  | 'note'
  | 'settings'
  | 'home'
  | 'alert';

export interface VoiceSuggestionCandidate {
  intent: VoiceIntentType;
  confidence: number; // 0..100
  label: string;
  description?: string;
  icon: VoiceActionIcon;
  params: Record<string, string | number | boolean>;
  requiresSaveConfirmation?: boolean;
}

export interface ParsedVoiceCommand {
  rawTranscript: string;
  normalizedTranscript: string;
  primaryIntent: VoiceIntentType;
  confidence: number; // >= 80 — автовыполнение; 35..79 — уточнение; < 35 — сбой/диалог
  shouldAutoExecute: boolean;
  params: Record<string, string | number | boolean>;
  ttsResponse: string;
  suggestions: VoiceSuggestionCandidate[];
  requiresSaveConfirmation?: boolean;
}

export interface VoiceParserContext {
  knownClientNames?: readonly string[];
  knownIngredientNames?: readonly string[];
}
