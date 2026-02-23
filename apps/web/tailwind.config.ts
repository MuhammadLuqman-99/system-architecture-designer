import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: "class",
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      fontFamily: {
        sans: ["var(--font-manrope)"],
        mono: ["var(--font-ibm-plex-mono)"]
      },
      colors: {
        app: {
          950: "#0A0D10",
          900: "#11161B",
          850: "#161D24",
          800: "#1C242D",
          700: "#28323E",
          400: "#8A96A5",
          300: "#A4AFBC",
          200: "#C2CBD6",
          100: "#DEE3EA"
        },
        accent: {
          500: "#4C7A9A",
          400: "#5D8BAC"
        }
      }
    }
  },
  plugins: []
};

export default config;
