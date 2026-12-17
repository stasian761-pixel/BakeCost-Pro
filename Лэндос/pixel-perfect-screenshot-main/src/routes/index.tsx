import { useEffect, useState, type ReactNode } from "react";
import { createFileRoute } from "@tanstack/react-router";
import {
  ArrowRight,
  BadgeCheck,
  Boxes,
  Calculator,
  Check,
  CheckCircle2,
  Clock3,
  FileCheck2,
  KeyRound,
  LockKeyhole,
  MessageCircle,
  PackageCheck,
  Quote,
  Send,
  ShieldCheck,
  ShoppingBasket,
  Smartphone,
  Sparkles,
  UsersRound,
  WalletCards,
  WifiOff,
  X,
  XCircle,
  type LucideIcon,
} from "lucide-react";

import { PhoneDemo } from "@/components/bakecost/phone-demo";
import { Reveal } from "@/components/bakecost/reveal";
import { DEFAULT_ALPHA_SLOTS, parseAlphaSlots, type AlphaSlots } from "@/lib/alpha-slots";

const TELEGRAM_URL = "https://t.me/Bake_inform_bot?start=alpha";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "BakeCost Pro — закрытый альфа-тест для домашних кондитеров" },
      {
        name: "description",
        content:
          "Возвращайте до 350 ₽ с каждого торта и освобождайте до 5 часов в неделю. Закрытый набор в клуб Founding Chefs для домашних кондитеров на Android.",
      },
      {
        property: "og:title",
        content: "BakeCost Pro — закрытый альфа-тест для домашних кондитеров",
      },
      {
        property: "og:description",
        content:
          "Прозрачный учёт сырья, упёка, срезки и упаковки без Excel. Подайте заявку в закрытый клуб Founding Chefs.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: BakeCostLanding,
});

interface MarketCard {
  price: string;
  text: string;
  icon: LucideIcon;
  index: string;
}

const marketCards: MarketCard[] = [
  {
    price: "200–250 ₽",
    text: "Масло 82,5% (180 г) — постоянные ценовые качели в рознице и по акциям",
    icon: ShoppingBasket,
    index: "01",
  },
  {
    price: "2 200–3 500 ₽",
    text: "Творожный сыр Cremette (2–2,2 кг) на маркетплейсах и у поставщиков",
    icon: PackageCheck,
    index: "02",
  },
  {
    price: "3 800–4 600 ₽",
    text: "Шоколад Callebaut 811 (2,5 кг) закрепился на новом высоком плато",
    icon: Boxes,
    index: "03",
  },
  {
    price: "280–320 ₽",
    text: "Усиленная подложка 3,2 мм + коробка с окном + лента и пакет",
    icon: FileCheck2,
    index: "04",
  },
];

interface Benefit {
  tag: string;
  title: string;
  text: string;
  icon: LucideIcon;
}

const benefits: Benefit[] = [
  {
    tag: "Спокойствие в цене",
    title: "Уверенность в каждой названной цене — без ночных пересчётов",
    text: "Вы спокойно называете стоимость торта за 3 секунды и точно знаете, сколько останется чистыми на руках, даже если утром в магазине ценники снова поменялись. Не нужно тратить вечера на переписывание тетрадки и переживать, что работаете в минус — обновили одну цифру по пути с закупки, и ваш заработок уже защищён.",
    icon: Calculator,
  },
  {
    tag: "Защита маржи",
    title: "Работаете на свой кошелёк, а не на поставщика коробок",
    text: "Упёк бисквита (+10%), технологическая срезка (+12%), усиленная подложка с коробкой (280 ₽) и налог самозанятого (4% / 6%) закладываются автоматически — вы перестаёте незаметно доплачивать за заказ из своего кармана.",
    icon: ShieldCheck,
  },
  {
    tag: "Уверенные продажи",
    title: "Клиент переводит предоплату за 2 минуты без лишних споров",
    text: "Вместо длинной переписки «текстом на коленке» вы отправляете аккуратную картинку-смету с описанием начинки, допустимым весом ручной работы (±150 г) и QR-кодом СБП на 50% задатка. Заказчик видит профессионализм и не торгуется.",
    icon: Send,
  },
  {
    tag: "Эргономика кухни",
    title: "Спокойная работа на кухне без рекламы и грязного экрана",
    text: "Никаких всплывающих видеороликов, паролей и вылетов. Крупные кнопки под пальцы в перчатках, экран не гаснет во время взбивания крема, а вся база работает даже без интернета.",
    icon: Smartphone,
  },
];

interface ClubStep {
  title: string;
  text: string;
  icon: LucideIcon;
}

const clubSteps: ClubStep[] = [
  {
    title: "Шаг 1 • 1 минута",
    text: "Ответьте на 4 вопроса в Telegram-боте (Android, поток 3+/нед, согласие с правилами пула).",
    icon: MessageCircle,
  },
  {
    title: "Шаг 2 • Вход в клуб",
    text: "После одобрения вы получите личный ключ доступа, файл APK и приглашение в закрытый чат 15 мастеров.",
    icon: KeyRound,
  },
  {
    title: "Шаг 3 • Ваш бонус",
    text: "Прогоните 3 реальных заказа за 14 дней и поделитесь отзывом — получите 3 месяца PRO бесплатно + персональную скидку на подписку навсегда. Все ваши рецепты и клиенты остаются с вами.",
    icon: BadgeCheck,
  },
];

function placesLabel(count: number) {
  const lastTwo = count % 100;
  const last = count % 10;
  if (lastTwo >= 11 && lastTwo <= 14) return "мест";
  if (last === 1) return "место";
  if (last >= 2 && last <= 4) return "места";
  return "мест";
}

function TelegramCta({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <a
      href={TELEGRAM_URL}
      target="_blank"
      rel="noopener noreferrer"
      className={`cta-button ${className}`}
    >
      <span>{children}</span>
      <ArrowRight className="cta-arrow" size={20} strokeWidth={2.2} aria-hidden="true" />
    </a>
  );
}

export function BakeCostLanding() {
  const [slots, setSlots] = useState<AlphaSlots>(DEFAULT_ALPHA_SLOTS);

  useEffect(() => {
    const controller = new AbortController();

    async function loadSlots() {
      try {
        const response = await fetch("/api/alpha/slots", {
          signal: controller.signal,
          cache: "no-store",
        });
        if (!response.ok || !response.headers.get("content-type")?.includes("application/json")) {
          return;
        }

        const nextSlots = parseAlphaSlots(await response.json());
        if (nextSlots) setSlots(nextSlots);
      } catch {
        // The endpoint is optional: the published default remains visible in preview and offline.
      }
    }

    void loadSlots();
    return () => controller.abort();
  }, []);

  return (
    <div className="page-surface">
      <div className="ambient-sphere ambient-one" aria-hidden="true" />
      <div className="ambient-sphere ambient-two" aria-hidden="true" />
      <div className="ambient-sphere ambient-three" aria-hidden="true" />

      <header className="site-container pt-4 sm:pt-6">
        <div className="topbar">
          <div className="flex items-center gap-3">
            <span className="brand-dot" aria-hidden="true" />
            <p className="font-display text-[13px] font-semibold tracking-[-0.035em] sm:text-sm">
              BakeCost Pro <span className="text-muted-foreground">• Founding Chefs</span>
            </p>
          </div>
          <div className="live-pill" role="status" aria-live="polite">
            <span className="pulse-dot" aria-hidden="true" />
            <span className="tabular-nums">
              Закрытый пул (Android): {slots.remaining} из {slots.total} свободно
            </span>
          </div>
        </div>
      </header>

      <main>
        <section className="site-container grid gap-14 pb-20 pt-12 sm:pt-16 lg:grid-cols-[1.12fr_0.88fr] lg:items-center lg:gap-12 lg:pb-28 lg:pt-20">
          <div>
            <Reveal>
              <div className="eyebrow-tag">
                <LockKeyhole size={13} aria-hidden="true" />
                Закрытый набор • Только по анкете
              </div>
              <h1 className="hero-title mt-6">
                Возвращайте <span className="headline-accent">до 350 ₽</span> с каждого торта и
                освобождайте <span className="headline-accent">до 5 часов</span> в неделю от ручных
                расчётов
              </h1>
              <p className="mt-6 max-w-[650px] text-[15px] leading-[1.75] text-muted-foreground sm:text-base">
                Закрытый кухонный движок для домашних кондитеров на Android: прозрачный учёт сырья,
                упёка, срезки и упаковки без Excel, таблиц и зависимости от интернета. Вы сразу
                видите, сколько кладёте{" "}
                <strong className="font-extrabold text-sage">чистыми в карман</strong>, а клиент
                быстрее переводит задаток по готовой смете.
              </p>
            </Reveal>

            <Reveal delay={90}>
              <ul className="mt-8 space-y-4">
                <li className="flex items-start gap-3">
                  <span className="check-badge mt-0.5">
                    <Check size={15} strokeWidth={2.5} aria-hidden="true" />
                  </span>
                  <p className="text-sm leading-[1.65] text-muted-foreground sm:text-[15px]">
                    <strong className="font-display font-semibold tabular-nums text-sage">
                      +15 000 – 35 000 ₽/мес
                    </strong>{" "}
                    сохраняется за счёт мгновенного пересчёта цен при скачках стоимости масла, сыра
                    и шоколада
                  </p>
                </li>
                <li className="flex items-start gap-3">
                  <span className="check-badge mt-0.5">
                    <Clock3 size={15} strokeWidth={2.2} aria-hidden="true" />
                  </span>
                  <p className="text-sm leading-[1.65] text-muted-foreground sm:text-[15px]">
                    <strong className="font-display font-semibold text-foreground">
                      Минус 3–5 часов рутины в неделю
                    </strong>{" "}
                    — диаметры форм пересчитываются сами с целыми яйцами, а смета с QR СБП уходит в
                    мессенджер за 1 нажатие
                  </p>
                </li>
                <li className="flex items-start gap-3">
                  <span className="check-badge mt-0.5">
                    <WifiOff size={15} strokeWidth={2.2} aria-hidden="true" />
                  </span>
                  <p className="text-sm leading-[1.65] text-muted-foreground sm:text-[15px]">
                    <strong className="font-display font-semibold text-foreground">
                      0% рекламы и паролей
                    </strong>{" "}
                    — работает на кухне даже без интернета, экран не гаснет в процессе замеса
                  </p>
                </li>
              </ul>
            </Reveal>

            <Reveal delay={150}>
              <div className="mt-9 max-w-[540px]">
                <TelegramCta className="sm:min-w-[340px]">
                  Подать заявку в закрытый клуб
                </TelegramCta>
                <p className="mt-4 flex items-start gap-2 text-xs leading-relaxed text-muted-foreground">
                  <MessageCircle className="mt-0.5 shrink-0 text-primary" size={14} />4 коротких
                  вопроса в Telegram-боте • Бесплатно в обмен на разбор 3 реальных заказов за 14
                  дней
                </p>
              </div>
            </Reveal>
          </div>

          <Reveal delay={130} className="lg:pl-2">
            <PhoneDemo />
          </Reveal>
        </section>

        <section className="site-container py-20 sm:py-24" aria-labelledby="market-title">
          <Reveal>
            <div className="max-w-[910px]">
              <p className="section-kicker">Математика рынка • 2025–2026</p>
              <h2 id="market-title" className="section-title mt-4">
                Почему 20 тортов по старым расчётам съедают 15 000 – 35 000 ₽ вашей чистой прибыли
                каждый месяц?
              </h2>
              <p className="mt-5 max-w-[780px] text-sm leading-relaxed text-muted-foreground sm:text-base">
                По данным российского рынка за 2025–2026 гг. закупочные цены постоянно скачут и
                закрепились на новом высоком уровне:
              </p>
            </div>
          </Reveal>

          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {marketCards.map((card, index) => {
              const Icon = card.icon;
              return (
                <Reveal key={card.index} delay={index * 70}>
                  <article className="market-card glass-card flex h-full min-h-[250px] flex-col rounded-3xl p-5 sm:p-6">
                    <div className="flex items-start justify-between">
                      <span className="market-icon">
                        <Icon size={21} strokeWidth={1.7} aria-hidden="true" />
                      </span>
                      <span className="font-display text-xs font-semibold tabular-nums text-muted-foreground">
                        / {card.index}
                      </span>
                    </div>
                    <p className="display-number mt-7 text-[clamp(1.65rem,2.2vw,2.1rem)] font-semibold leading-[1.12] text-primary">
                      {card.price}
                    </p>
                    <p className="mt-4 text-sm leading-[1.65] text-muted-foreground">{card.text}</p>
                  </article>
                </Reveal>
              );
            })}
          </div>

          <Reveal delay={100}>
            <blockquote className="quote-panel mt-8 p-6 sm:p-8">
              <Quote className="text-primary" size={28} strokeWidth={1.5} aria-hidden="true" />
              <p className="mt-4 max-w-[970px] font-display text-lg font-medium leading-[1.55] tracking-[-0.025em] sm:text-xl">
                В кондитерских сообществах всё чаще пишут одно и то же: «Выручка за месяц вроде
                приличная, но после закупки остаётся 700 ₽ чистыми за 6 часов на ногах».
              </p>
            </blockquote>
            <p className="mt-8 max-w-[1040px] text-base leading-[1.75] text-muted-foreground sm:text-lg">
              <strong className="font-extrabold text-foreground">
                Вам не нужно считать всё это самой и тратить вечера на таблицы.
              </strong>{" "}
              Просто вбейте новую цену продукта прямо на кассе или по пути домой — и у вас в
              телефоне всегда будет самый точный, актуальный расчёт с учётом реальной стоимости
              сырья и тары.
            </p>
          </Reveal>
        </section>

        <section className="site-container py-16 sm:py-20" aria-labelledby="benefits-title">
          <Reveal>
            <div className="mb-10 max-w-[760px]">
              <p className="section-kicker">Не ещё одна таблица, а спокойная система</p>
              <h2 id="benefits-title" className="section-title mt-4">
                Ваша кухня. Ваши рецепты. Ваша настоящая прибыль.
              </h2>
            </div>
          </Reveal>
          <div className="grid gap-5 md:grid-cols-2">
            {benefits.map((benefit, index) => {
              const Icon = benefit.icon;
              return (
                <Reveal key={benefit.tag} delay={(index % 2) * 80}>
                  <article className="benefit-card glass-card h-full rounded-3xl p-6 sm:p-8">
                    <div className="flex items-start justify-between gap-4">
                      <span className="benefit-tag">{benefit.tag}</span>
                      <span className="benefit-icon shrink-0">
                        <Icon size={22} strokeWidth={1.7} aria-hidden="true" />
                      </span>
                    </div>
                    <h3 className="mt-7 max-w-[470px] font-display text-xl font-semibold leading-[1.4] tracking-[-0.035em] sm:text-[22px]">
                      {benefit.title}
                    </h3>
                    <p className="mt-4 text-sm leading-[1.8] text-muted-foreground sm:text-[15px]">
                      {benefit.text}
                    </p>
                  </article>
                </Reveal>
              );
            })}
          </div>
        </section>

        <section className="site-container py-20 sm:py-24" aria-labelledby="filter-title">
          <Reveal>
            <div className="max-w-[780px]">
              <p className="section-kicker">Фильтр своих</p>
              <h2 id="filter-title" className="section-title mt-4">
                Честно до заявки: этот тест подойдёт не всем
              </h2>
            </div>
          </Reveal>

          <div className="mt-10 grid gap-5 lg:grid-cols-2">
            <Reveal>
              <article className="filter-card filter-card-positive p-6 sm:p-8">
                <div className="flex items-center gap-4">
                  <span className="filter-heading-icon filter-heading-positive">
                    <CheckCircle2 size={23} strokeWidth={1.8} aria-hidden="true" />
                  </span>
                  <div>
                    <p className="text-xs font-extrabold uppercase tracking-[0.08em] text-sage">
                      Для кого этот закрытый тест
                    </p>
                    <h3 className="mt-1 font-display text-xl font-semibold tracking-[-0.035em]">
                      Вы — наш человек, если:
                    </h3>
                  </div>
                </div>
                <ul className="filter-list mt-7">
                  <li>
                    <Check className="mt-1 shrink-0 text-sage" size={18} strokeWidth={2.4} />
                    <span>
                      Печёте от <strong>3 и более заказов в неделю</strong> на Android-смартфоне
                    </span>
                  </li>
                  <li>
                    <Check className="mt-1 shrink-0 text-sage" size={18} strokeWidth={2.4} />
                    <span>
                      Относитесь к кондитерке как к системному делу и хотите считать чистую прибыль
                      «в карман», а не выручку
                    </span>
                  </li>
                  <li>
                    <Check className="mt-1 shrink-0 text-sage" size={18} strokeWidth={2.4} />
                    <span>
                      Готовы за 14 дней провести 3 реальных заказа через приложение и дать честный
                      10-минутный отзыв
                    </span>
                  </li>
                </ul>
              </article>
            </Reveal>

            <Reveal delay={90}>
              <article className="filter-card filter-card-negative p-6 sm:p-8">
                <div className="flex items-center gap-4">
                  <span className="filter-heading-icon filter-heading-negative">
                    <XCircle size={23} strokeWidth={1.8} aria-hidden="true" />
                  </span>
                  <div>
                    <p className="text-xs font-extrabold uppercase tracking-[0.08em] text-carmine">
                      Кому точно не подойдёт
                    </p>
                    <h3 className="mt-1 font-display text-xl font-semibold tracking-[-0.035em]">
                      Не оставляйте заявку, если:
                    </h3>
                  </div>
                </div>
                <ul className="filter-list mt-7">
                  <li>
                    <X className="mt-1 shrink-0 text-carmine" size={18} strokeWidth={2.4} />
                    <span>Вы печёте 1 торт в месяц для семьи и считаете «примерно на глаз»</span>
                  </li>
                  <li>
                    <X className="mt-1 shrink-0 text-carmine" size={18} strokeWidth={2.4} />
                    <span>
                      У вас iPhone (сейчас тестируем сборку только под Android — в боте можно встать
                      в лист ожидания iOS)
                    </span>
                  </li>
                  <li>
                    <X className="mt-1 shrink-0 text-carmine" size={18} strokeWidth={2.4} />
                    <span>Вы ищете громоздкую 1С-бухгалтерию для крупного цеха</span>
                  </li>
                  <li>
                    <X className="mt-1 shrink-0 text-carmine" size={18} strokeWidth={2.4} />
                    <span>
                      Берёте доступ «про запас на потом» — при неактивности 7 дней ключ аннулируется
                      автоматически и уходит следующему мастеру без восстановления
                    </span>
                  </li>
                </ul>
              </article>
            </Reveal>
          </div>
        </section>

        <section className="site-container py-20 sm:py-24" aria-labelledby="club-title">
          <Reveal>
            <div className="max-w-[900px]">
              <p className="section-kicker">Прозрачная сделка</p>
              <h2 id="club-title" className="section-title mt-4">
                Условия участия в клубе «Founding Chefs»
              </h2>
              <p className="mt-5 max-w-[800px] text-sm leading-[1.75] text-muted-foreground sm:text-base">
                Мы не открываем доступ всем подряд, чтобы не превращать тест в раздачу «бесплатных
                пробников». Вместо этого — честная сделка:
              </p>
            </div>
          </Reveal>

          <div className="mt-10 grid gap-5 md:grid-cols-3">
            {clubSteps.map((step, index) => {
              const Icon = step.icon;
              return (
                <Reveal key={step.title} delay={index * 80}>
                  <article className="step-card glass-card p-6 sm:p-7">
                    <div className="flex items-start justify-between gap-4">
                      <span className="step-number" aria-hidden="true">
                        0{index + 1}
                      </span>
                      <span className="benefit-icon">
                        <Icon size={21} strokeWidth={1.7} aria-hidden="true" />
                      </span>
                    </div>
                    <h3 className="mt-8 font-display text-lg font-semibold tracking-[-0.03em] text-primary">
                      {step.title}
                    </h3>
                    <p className="mt-4 text-sm leading-[1.75] text-muted-foreground">{step.text}</p>
                  </article>
                </Reveal>
              );
            })}
          </div>

          <Reveal delay={120}>
            <div className="final-panel mt-10 p-6 sm:p-10 lg:p-12">
              <div className="relative z-10 grid items-center gap-8 lg:grid-cols-[1fr_auto]">
                <div className="max-w-[650px]">
                  <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-[0.09em] text-primary">
                    <Sparkles size={15} aria-hidden="true" />3 заказа • 14 дней • 3 месяца PRO +
                    скидка навсегда
                  </div>
                  <h2 className="mt-4 font-display text-2xl font-semibold leading-[1.3] tracking-[-0.04em] sm:text-3xl">
                    Готовы узнать, сколько вы действительно зарабатываете?
                  </h2>
                  <div className="mt-5 flex flex-wrap gap-x-5 gap-y-2 text-xs font-semibold text-muted-foreground">
                    <span className="flex items-center gap-2">
                      <UsersRound size={15} className="text-sage" /> Закрытый чат 15 мастеров
                    </span>
                    <span className="flex items-center gap-2">
                      <WalletCards size={15} className="text-sage" /> Бесплатно за честный отзыв
                    </span>
                  </div>
                </div>
                <div className="lg:max-w-[390px]">
                  <TelegramCta>
                    Пройти отбор в Telegram-боте (осталось {slots.remaining}{" "}
                    {placesLabel(slots.remaining)})
                  </TelegramCta>
                  <p className="mt-3 text-center text-[11px] font-semibold text-muted-foreground">
                    Без оплаты, регистрации на сайте и передачи контактов
                  </p>
                </div>
              </div>
            </div>
          </Reveal>
        </section>
      </main>

      <footer className="site-container pb-8 pt-4 sm:pb-10">
        <div className="border-t border-glass-border pt-7 text-center">
          <p className="mx-auto flex max-w-[760px] items-start justify-center gap-2 text-xs leading-relaxed text-muted-foreground">
            <LockKeyhole className="mt-0.5 shrink-0" size={13} aria-hidden="true" />
            Этот сайт не использует cookies, не собирает телефоны/почту и не подключает сторонние
            счётчики аналитики.
          </p>
          <p className="mt-5 font-display text-[11px] font-semibold tracking-[-0.02em] text-muted-foreground">
            BakeCost Pro • V1 MVP Kitchen Engine • Закрытый альфа-тест
          </p>
        </div>
      </footer>
    </div>
  );
}
