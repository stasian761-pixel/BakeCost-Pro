import { describe, expect, it } from 'vitest';
import {
  levenshteinDistance,
  normalizeRussianNumbers,
  parseKitchenVoiceCommand,
  stemRussianWord,
} from '../voice-command-parser';

describe('VoiceCommandParser (VF-013: Алгоритмический голосовой NLU)', () => {
  describe('normalizeRussianNumbers', () => {
    it('переводит сложные числительные и разговорные меры в числа', () => {
      expect(normalizeRussianNumbers('форма двадцать два сантиметра')).toBe('форма 22 сантиметра');
      expect(normalizeRussianNumbers('зафиксируй вес две тысячи сто двадцать грамм')).toBe(
        'зафиксируй вес 2120 грамм',
      );
      expect(normalizeRussianNumbers('умножить на полтора')).toBe('умножить на 1.5');
      expect(normalizeRussianNumbers('взять полкило муки')).toBe('взять 500 грамм муки');
      expect(normalizeRussianNumbers('два с половиной килограмма')).toBe('2.5 килограмма');
      expect(normalizeRussianNumbers('с шестнадцатой на двадцать вторую')).toBe('с 16 на 22');
    });
  });

  describe('stemRussianWord & levenshteinDistance', () => {
    it('приводит словоформы к общей основе и считает опечатки', () => {
      expect(stemRussianWord('маленькая')).toBe(stemRussianWord('маленькую'));
      expect(stemRussianWord('сливки')).toBe('сливк');
      expect(levenshteinDistance('креметте', 'кремаетте')).toBe(1);
    });
  });

  describe('Прямая навигация и параметрические команды (без жаргона)', () => {
    it('распознаёт естественные команды пересчёта формы и не содержит «Скейлер»/«Геометрия»', () => {
      const phrases = ['Пересчитай форму', 'Другой диаметр', 'Размер формы', 'Увеличь торт'];

      for (const phrase of phrases) {
        const parsed = parseKitchenVoiceCommand(phrase);
        expect(parsed.primaryIntent).toBe('NAVIGATE_PAN_RESCALE');
        expect(parsed.shouldAutoExecute).toBe(true);
        expect(parsed.confidence).toBeGreaterThanOrEqual(80);
        expect(parsed.ttsResponse.toLowerCase()).not.toContain('скейлер');
        expect(parsed.ttsResponse.toLowerCase()).not.toContain('геометр');
      }
    });

    it('извлекает диаметры из фраз «Переведи с 16 на 22» и «форма двадцать два вместо восемнадцати»', () => {
      const res1 = parseKitchenVoiceCommand('Переведи с шестнадцати на двадцать два');
      expect(res1.primaryIntent).toBe('SCALE_DIAMETER');
      expect(res1.shouldAutoExecute).toBe(true);
      expect(res1.params.sourceDiameter).toBe(16);
      expect(res1.params.targetDiameter).toBe(22);

      const res2 = parseKitchenVoiceCommand('Форма 24 вместо 18');
      expect(res2.primaryIntent).toBe('SCALE_DIAMETER');
      expect(res2.params.sourceDiameter).toBe(18);
      expect(res2.params.targetDiameter).toBe(24);
    });

    it('распознаёт прямоугольные противни и квадратные формы', () => {
      const res = parseKitchenVoiceCommand('Противень тридцать на сорок');
      expect(res.primaryIntent).toBe('SCALE_RECTANGLE');
      expect(res.shouldAutoExecute).toBe(true);
      expect(res.params.widthCm).toBe(30);
      expect(res.params.lengthCm).toBe(40);
      expect(res.params.shape).toBe('rectangle');
    });

    it('распознаёт настройки калькулятора: упёк/срезка, упаковка, маржа', () => {
      const losses = parseKitchenVoiceCommand('Упёк десять срезка двенадцать');
      expect(losses.primaryIntent).toBe('SET_LOSS_PRESET');
      expect(losses.params.bakeLossPct).toBe(10);
      expect(losses.params.trimLossPct).toBe(12);

      const box = parseKitchenVoiceCommand('Добавь стандартную коробку');
      expect(box.primaryIntent).toBe('SET_PACKAGING');
      expect(box.params.presetCode).toBe('standard_cake_d24');

      const margin = parseKitchenVoiceCommand('Маржа пятьдесят процентов');
      expect(margin.primaryIntent).toBe('SET_MARGIN');
      expect(margin.params.marginPercent).toBe(50);
    });

    it('распознаёт навигацию по всем остальным экранам', () => {
      expect(parseKitchenVoiceCommand('Открой кладовую').primaryIntent).toBe('NAVIGATE_PANTRY');
      expect(parseKitchenVoiceCommand('Посчитай торт').primaryIntent).toBe('NAVIGATE_CALCULATOR');
      expect(parseKitchenVoiceCommand('Заказы').primaryIntent).toBe('NAVIGATE_ORDERS');
      expect(parseKitchenVoiceCommand('Календарь').primaryIntent).toBe('NAVIGATE_CALENDAR');
      expect(parseKitchenVoiceCommand('Настройки').primaryIntent).toBe('NAVIGATE_SETTINGS');
      expect(parseKitchenVoiceCommand('Главная').primaryIntent).toBe('NAVIGATE_HOME');
    });
  });

  describe('Запросы к БД, коммуникации и выдача на весах', () => {
    it('выделяет запрос цены ингредиента', () => {
      const res = parseKitchenVoiceCommand('Сколько стоит сливочное масло?');
      expect(res.primaryIntent).toBe('QUERY_PRICE');
      expect(res.shouldAutoExecute).toBe(true);
      expect(String(res.params.query)).toContain('масло');
    });

    it('распознаёт запросы по инфляции, горящим заказам и смене статуса', () => {
      expect(parseKitchenVoiceCommand('Что подорожало?').primaryIntent).toBe('QUERY_INFLATION');
      expect(parseKitchenVoiceCommand('Что сегодня отдавать?').primaryIntent).toBe(
        'QUERY_TODAY_ORDERS',
      );
      expect(parseKitchenVoiceCommand('Торт готов').primaryIntent).toBe('MARK_ORDER_READY');
    });

    it('находит клиента для звонка или WhatsApp по списку базы данных', () => {
      const call = parseKitchenVoiceCommand('Позвони Анне', {
        knownClientNames: ['Анна Смирнова', 'Марина Волкова'],
      });
      expect(call.primaryIntent).toBe('CALL_CLIENT');
      expect(call.params.clientName).toBe('Анна Смирнова');

      const wa = parseKitchenVoiceCommand('Напиши в WhatsApp Марине', {
        knownClientNames: ['Анна Смирнова', 'Марина Волкова'],
      });
      expect(wa.primaryIntent).toBe('WHATSAPP_CLIENT');
      expect(wa.params.clientName).toBe('Марина Волкова');
    });

    it('фиксирует фактический вес с весов в граммах и килограммах', () => {
      const grams = parseKitchenVoiceCommand('Зафиксируй вес две тысячи сто двадцать грамм');
      expect(grams.primaryIntent).toBe('RECORD_WEIGHT');
      expect(grams.params.grams).toBe(2120);
      expect(grams.params.weightKg).toBe(2.12);

      const kg = parseKitchenVoiceCommand('На весах 2.3 килограмма');
      expect(kg.primaryIntent).toBe('RECORD_WEIGHT');
      expect(kg.params.grams).toBe(2300);
    });
  });

  describe('Устный кухонный калькулятор вслух и диктовка заметок', () => {
    it('считает умножение граммовок и упёк без смены экрана', () => {
      const mul = parseKitchenVoiceCommand(
        'Сколько будет двести пятьдесят грамм умножить на полтора?',
      );
      expect(mul.primaryIntent).toBe('ORAL_KITCHEN_MATH');
      expect(mul.shouldAutoExecute).toBe(true);
      expect(mul.params.result).toBe(375);
      expect(mul.ttsResponse).toContain('375');

      const loss = parseKitchenVoiceCommand('Упёк 10 процентов от 500 грамм');
      expect(loss.primaryIntent).toBe('ORAL_KITCHEN_MATH');
      expect(loss.params.result).toBe(450);

      // Защита от деления на ноль
      const divZero = parseKitchenVoiceCommand('Раздели 500 на 0');
      expect(divZero.primaryIntent).not.toBe('ORAL_KITCHEN_MATH');
    });

    it('принимает явную диктовку заметки к заказу клиента', () => {
      const note = parseKitchenVoiceCommand('Запиши к заказу Марины: добавить вишню и без орехов', {
        knownClientNames: ['Марина Кравцова'],
      });
      expect(note.primaryIntent).toBe('DICTATE_ORDER_NOTE');
      expect(note.shouldAutoExecute).toBe(true);
      expect(note.params.clientName).toBe('Марина Кравцова');
      expect(note.params.noteText).toContain('добавить вишню и без орехов');
    });
  });

  describe('Умный смысловой фоллбэк (живая речь без точных ключей)', () => {
    it('предлагает Топ-2/3 кнопки для разговорной фразы о маленькой форме за < 15 мс', () => {
      const t0 = performance.now();
      const res = parseKitchenVoiceCommand(
        'Слушай, у меня форма слишком маленькая, нужно этот торт сделать побольше под гостей',
      );
      const elapsedMs = performance.now() - t0;

      expect(elapsedMs).toBeLessThan(15);
      expect(res.shouldAutoExecute).toBe(false);
      expect(res.confidence).toBeGreaterThanOrEqual(35);
      expect(res.confidence).toBeLessThan(80);
      expect(res.suggestions.length).toBeGreaterThanOrEqual(2);
      expect(res.suggestions[0].intent).toBe('NAVIGATE_PAN_RESCALE');
      expect(res.suggestions.some((s) => s.intent === 'NAVIGATE_CALCULATOR')).toBe(true);
    });

    it('предлагает сохранить живую фразу с именем клиента в заметку заказа', () => {
      const res = parseKitchenVoiceCommand(
        'Марина просила добавить побольше вишни и не класть грецкий орех',
        { knownClientNames: ['Марина Кравцова'] },
      );

      expect(res.shouldAutoExecute).toBe(false);
      expect(res.suggestions[0].intent).toBe('DICTATE_ORDER_NOTE');
      expect(res.suggestions[0].params.clientName).toBe('Марина Кравцова');
      expect(res.suggestions[0].label).toContain('Марина Кравцова');
    });

    it('не падает на посторонних фразах и отдаёт базовые подсказки', () => {
      const res = parseKitchenVoiceCommand('Какая сегодня чудесная погода за окном');
      expect(res.primaryIntent).toBe('UNKNOWN_SUGGEST');
      expect(res.shouldAutoExecute).toBe(false);
      expect(res.suggestions.length).toBe(3);
    });

    it('корректно считает упёк, обрезку, уварку, усушку и потерю влаги с составным весом (1 кг 50 г)', () => {
      const bake = parseKitchenVoiceCommand('сколько будет упёк 12% от 1 кг 50 г');
      expect(bake.primaryIntent).toBe('ORAL_KITCHEN_MATH');
      expect(bake.shouldAutoExecute).toBe(true);
      expect(bake.params.pct).toBe(12);
      expect(bake.params.weight).toBe(1050);
      expect(bake.params.lossGrams).toBe(126);
      expect(bake.params.result).toBe(924);
      expect(bake.ttsResponse).toContain('1050 грамм');
      expect(bake.ttsResponse).toContain('126 грамм');
      expect(bake.ttsResponse).toContain('924 грамм');

      const trim = parseKitchenVoiceCommand('обрезка 12% от 1 кг 50 г');
      expect(trim.primaryIntent).toBe('ORAL_KITCHEN_MATH');
      expect(trim.params.weight).toBe(1050);
      expect(trim.params.result).toBe(924);
      expect(trim.ttsResponse).toContain('обрезке');

      const boilDown = parseKitchenVoiceCommand('уварка 15% с 2 кг');
      expect(boilDown.primaryIntent).toBe('ORAL_KITCHEN_MATH');
      expect(boilDown.params.weight).toBe(2000);
      expect(boilDown.params.lossGrams).toBe(300);
      expect(boilDown.params.result).toBe(1700);
      expect(boilDown.ttsResponse).toContain('уварке');

      const moisture = parseKitchenVoiceCommand('испарение влаги 10% от 1.5 кг');
      expect(moisture.primaryIntent).toBe('ORAL_KITCHEN_MATH');
      expect(moisture.params.weight).toBe(1500);
      expect(moisture.params.result).toBe(1350);
      expect(moisture.ttsResponse).toContain('испарении влаги');

      const reversedOrder = parseKitchenVoiceCommand('усушка от 1 кг 200 г 20%');
      expect(reversedOrder.primaryIntent).toBe('ORAL_KITCHEN_MATH');
      expect(reversedOrder.params.weight).toBe(1200);
      expect(reversedOrder.params.lossGrams).toBe(240);
      expect(reversedOrder.params.result).toBe(960);
    });

    it('корректно умножает и делит составной вес (1 кг 50 г и кг) и фиксирует вес с весов', () => {
      const mulKgG = parseKitchenVoiceCommand('1 кг 50 г умножить на полтора');
      expect(mulKgG.primaryIntent).toBe('ORAL_KITCHEN_MATH');
      expect(mulKgG.params.result).toBe(1575);
      expect(mulKgG.ttsResponse).toContain('1575 грамм');

      const divKg = parseKitchenVoiceCommand('2 кг разделить на 4');
      expect(divKg.primaryIntent).toBe('ORAL_KITCHEN_MATH');
      expect(divKg.params.result).toBe(500);
      expect(divKg.ttsResponse).toContain('500 грамм');

      const weightRec = parseKitchenVoiceCommand('зафиксируй вес 1 кг 50 г');
      expect(weightRec.primaryIntent).toBe('RECORD_WEIGHT');
      expect(weightRec.params.grams).toBe(1050);
      expect(weightRec.params.weightKg).toBe(1.05);
    });

    it('поддерживает все падежи и роды создания и не путает вес/проценты с формой или пресетом потерь', () => {
      const newOrder = parseKitchenVoiceCommand('новый заказ');
      expect(newOrder.primaryIntent).toBe('CREATE_ORDER');
      expect(newOrder.shouldAutoExecute).toBe(true);

      const newPantry = parseKitchenVoiceCommand('новое сырьё');
      expect(newPantry.primaryIntent).toBe('CREATE_PANTRY_ITEM');
      expect(newPantry.shouldAutoExecute).toBe(true);

      const newSub = parseKitchenVoiceCommand('новую заготовку');
      expect(newSub.primaryIntent).toBe('CREATE_SUBRECIPE');
      expect(newSub.shouldAutoExecute).toBe(true);

      const presetWithОбрезка = parseKitchenVoiceCommand('поставь упёк 10 и обрезку 12');
      expect(presetWithОбрезка.primaryIntent).toBe('SET_LOSS_PRESET');
      expect(presetWithОбрезка.params.bakeLossPct).toBe(10);
      expect(presetWithОбрезка.params.trimLossPct).toBe(12);

      const lossNoLeak = parseKitchenVoiceCommand('упёк 12% 500 г');
      expect(lossNoLeak.primaryIntent).toBe('ORAL_KITCHEN_MATH');
      expect(lossNoLeak.params.result).toBe(440);

      const weightNotPan = parseKitchenVoiceCommand('пересчитай торт на 10 кг');
      expect(weightNotPan.primaryIntent).not.toBe('SCALE_DIAMETER');
    });
  });
});
