import type { Config } from "tailwindcss";
const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: { navy: { DEFAULT: "#0b2545", 600: "#1d4e89", 700: "#13315c", 800: "#0b2545", 900: "#071a33" } },
      fontFamily: { sans: ['"Segoe UI"', "system-ui", "-apple-system", "Roboto", "sans-serif"] },
    },
  },
  plugins: [],
};
export default config;
