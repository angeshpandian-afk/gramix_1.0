import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: "class",
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        grammix: {
          blue: "#1d4ed8",
          navy: "#0f2c59",
          cyan: "#0ea5e9",
          red: "#dc2626",
          yellow: "#eab308",
          green: "#15803d",
        },
      },
    },
  },
  plugins: [],
};

export default config;
