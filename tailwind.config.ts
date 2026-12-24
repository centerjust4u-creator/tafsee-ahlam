import type { Config } from "tailwindcss";

// الهوية البصرية: ليل كحلي عميق، ذهب هادئ، بنفسجي ناعم للتدرجات، زجاج شفاف للبطاقات.
export default {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        night: {
          950: "#050a1a",
          900: "#0a1128",
          800: "#111a38",
          700: "#1a2550",
          600: "#26336a",
        },
        gold: {
          200: "#f6e3b4",
          300: "#ecd08a",
          400: "#d9b25f",
          500: "#c39a43",
          600: "#9c7a30",
        },
        violet: {
          300: "#c4b5fd",
          400: "#a08cf0",
          500: "#7c68d8",
          700: "#3f2f86",
          900: "#1e1645",
        },
        mist: {
          100: "#eef0f8",
          200: "#d3d8ea",
          300: "#bcc4dc",
          400: "#9aa4c2",
        },
        ok: "#6fd3a0",
        warn: "#f0b45a",
        bad: "#f08a8a",
      },
      fontFamily: {
        display: ["Cairo", "Tajawal", "Segoe UI", "Tahoma", "sans-serif"],
        body: ["Tajawal", "Cairo", "Segoe UI", "Tahoma", "sans-serif"],
      },
      boxShadow: {
        glow: "0 0 40px -8px rgba(217,178,95,.45)",
        card: "0 20px 50px -24px rgba(0,0,0,.7)",
      },
      keyframes: {
        twinkle: { "0%,100%": { opacity: ".25" }, "50%": { opacity: "1" } },
        float: { "0%,100%": { transform: "translateY(0)" }, "50%": { transform: "translateY(-8px)" } },
        rise: { "0%": { opacity: "0", transform: "translateY(14px)" }, "100%": { opacity: "1", transform: "none" } },
      },
      animation: {
        twinkle: "twinkle 4s ease-in-out infinite",
        float: "float 9s ease-in-out infinite",
        rise: "rise .8s cubic-bezier(.2,.7,.2,1) both",
      },
    },
  },
  plugins: [],
} satisfies Config;
