/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: "class",
  content: ["./app/**/*.{js,jsx,ts,tsx}", "./src/**/*.{js,jsx,ts,tsx}"],
  presets: [require("nativewind/preset")],
  theme: {
    extend: {
      colors: {
        // Design System tokens from F:\Идеи и MVP\V1 MVP\Design\Readme.md
        background: "#FAF7F2", // Теплый крем / Светлое тесто
        foreground: "#34302B", // Темный какао / Эспрессо
        surface: "rgba(255, 255, 255, 0.72)", // Матовое стекло
        primary: {
          DEFAULT: "#C4552D", // Теплая терракота / Карамель
          foreground: "#FCFBF9",
        },
        secondary: {
          DEFAULT: "#E8CBB5", // Теплый песок / Абрикос
          foreground: "#6E331A",
        },
        success: {
          DEFAULT: "#4E8657", // Шалфейный зеленый
          foreground: "#FCFBF9",
        },
        accent: {
          DEFAULT: "#CAE6CF", // Мятный оттенок
          foreground: "#2E5E37",
        },
        destructive: "#CF382B", // Ягодный красный / Кармин
        muted: {
          DEFAULT: "#EEEAE3", // Овсяное молоко
          foreground: "#7F776E", // Теплый сланец
        },
        border: "rgba(88, 80, 72, 0.12)",
        input: "rgba(88, 80, 72, 0.14)",

        // Kitchen ergonomic aliases
        kitchen: {
          bg: "#FAF7F2",
          surface: "rgba(255, 255, 255, 0.85)",
          cardBorder: "rgba(88, 80, 72, 0.12)",
          textPrimary: "#34302B",
          textSecondary: "#7F776E",
          accentCaramel: "#C4552D",
          profitGreen: "#4E8657",
          lossRed: "#CF382B",
          warningAmber: "#E8CBB5",
          kitchenDark: "#34302B",
        },
      },
      fontFamily: {
        sans: ["Manrope", "sans-serif"],
        display: ["Sora", "sans-serif"],
      },
      minHeight: {
        touchBase: "48px", // Минимальный touch target по стандарту Google Material
        touchCore: "56px", // Увеличенный touch target для ключевых CTA в перчатках
      },
      minWidth: {
        touchBase: "48px",
        touchCore: "56px",
      },
      borderRadius: {
        kitchen: "16px",
      },
    },
  },
  plugins: [],
};
