import { useEffect, useState } from "react";
import {
  Check,
  LockKeyhole,
  Send,
  ShoppingBasket,
  WalletCards,
  WifiOff,
  Zap,
  type LucideIcon,
} from "lucide-react";

interface DemoStep {
  label: string;
  text: string;
  icon: LucideIcon;
}

const demoSteps: DemoStep[] = [
  {
    label: "Шаг 1 • В магазине",
    text: "Обновили цену масла 82,5% — ввели 1 цифру в Кладовой",
    icon: ShoppingBasket,
  },
  {
    label: "Шаг 2 • За 1 секунду",
    text: "Все 24 торта пересчитались сами (упёк +10%, срезка +12%, коробка 280 ₽, налог 4%)",
    icon: Zap,
  },
  {
    label: "Шаг 3 • В мессенджере",
    text: "Ушла красивая смета + QR СБП (вес ±150 г и задаток 50% без споров)",
    icon: Send,
  },
];

export function PhoneDemo() {
  const [activeStep, setActiveStep] = useState(0);
  const [videoReady, setVideoReady] = useState(false);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const interval = window.setInterval(() => {
      setActiveStep((current) => (current + 1) % demoSteps.length);
    }, 2800);

    return () => window.clearInterval(interval);
  }, []);

  return (
    <div>
      <div className="phone-wrap">
        <div className="phone-shell">
          <div className="phone-screen">
            <div className="phone-notch" aria-hidden="true" />
            <div className="phone-status" aria-hidden="true">
              <span>09:41</span>
              <span className="flex items-center gap-1.5">
                <WifiOff size={11} /> offline
              </span>
            </div>

            <video
              className={`demo-video ${videoReady ? "is-ready" : ""}`}
              src="/demo.mp4"
              autoPlay
              muted
              loop
              playsInline
              preload="auto"
              aria-label="Демонстрация работы BakeCost Pro"
              aria-hidden={!videoReady}
              onCanPlay={() => setVideoReady(true)}
              onError={() => setVideoReady(false)}
            />

            <div className="demo-fallback" aria-hidden={videoReady}>
              <div className="mt-4 flex items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="brand-dot !h-2 !w-2 !shadow-none" aria-hidden="true" />
                    <p className="font-display text-[15px] font-semibold tracking-[-0.04em]">
                      BakeCost Pro
                    </p>
                  </div>
                  <p className="mt-1 text-[10px] font-semibold text-muted-foreground">
                    Кухонный движок • всё под контролем
                  </p>
                </div>
                <span className="rounded-full bg-sage-soft px-2.5 py-1 text-[9px] font-extrabold text-sage">
                  15-СЕКУНДНОЕ ДЕМО
                </span>
              </div>

              <div className="mt-4 flex items-center gap-3">
                <div className="demo-progress-track flex-1">
                  <div
                    className="demo-progress-value"
                    style={{ width: `${((activeStep + 1) / demoSteps.length) * 100}%` }}
                  />
                </div>
                <span className="font-display text-[10px] font-semibold tabular-nums text-muted-foreground">
                  0{activeStep + 1} / 03
                </span>
              </div>

              <div className="mt-3">
                {demoSteps.map((step, index) => {
                  const Icon = step.icon;
                  return (
                    <div
                      className={`demo-step ${activeStep === index ? "is-active" : ""}`}
                      key={step.label}
                    >
                      <span className="demo-step-icon">
                        <Icon size={17} strokeWidth={1.9} />
                      </span>
                      <div>
                        <p className="font-display text-[10px] font-semibold tracking-[-0.02em] text-primary">
                          {step.label}
                        </p>
                        <p className="mt-1 text-[11px] font-medium leading-[1.45] text-foreground">
                          {step.text}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="profit-plaque">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <WalletCards size={22} strokeWidth={1.8} />
                    <div>
                      <p className="text-[9px] font-extrabold uppercase tracking-[0.08em]">
                        Чистыми в карман
                      </p>
                      <p className="font-display text-[21px] font-bold tracking-[-0.045em] tabular-nums">
                        +2 140 ₽ <span className="text-[11px] font-medium">с торта</span>
                      </p>
                    </div>
                  </div>
                  <span className="check-badge !bg-sage !text-primary-foreground">
                    <Check size={15} strokeWidth={2.5} />
                  </span>
                </div>
              </div>

              <div className="mt-3 flex items-center justify-center gap-1.5 text-[9px] font-semibold text-muted-foreground">
                <LockKeyhole size={11} />
                Без паролей, рекламы и Excel
              </div>
            </div>
          </div>
        </div>
      </div>
      <p className="mx-auto mt-5 flex max-w-[350px] items-start justify-center gap-2 text-center text-xs leading-relaxed text-muted-foreground">
        <LockKeyhole className="mt-0.5 shrink-0" size={13} />
        Все рецепты и заказы хранятся только в памяти вашего телефона (SQLite).
      </p>
    </div>
  );
}
