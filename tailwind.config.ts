import type { Config } from "tailwindcss";

const config: Config = {
    content: [
        "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
        "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    ],
    theme: {
        extend: {
            colors: {
                primary: {
                    50: "#eef7ff",
                    100: "#d9edff",
                    200: "#bcdfff",
                    300: "#8ecbff",
                    400: "#59adff",
                    500: "#338bff",
                    600: "#1a6af5",
                    700: "#1454e1",
                    800: "#1744b6",
                    900: "#193c8f",
                    950: "#142657",
                },
                accent: {
                    50: "#fdf4ff",
                    100: "#fae8ff",
                    200: "#f5d0fe",
                    300: "#f0abfc",
                    400: "#e879f9",
                    500: "#d946ef",
                    600: "#c026d3",
                    700: "#a21caf",
                    800: "#86198f",
                    900: "#701a75",
                    950: "#4a044e",
                },
                sidebar: {
                    bg: "#0f172a",
                    hover: "#1e293b",
                    active: "#334155",
                    text: "#94a3b8",
                    textActive: "#f8fafc",
                },
            },
            fontFamily: {
                sans: ["Inter", "system-ui", "sans-serif"],
            },
        },
    },
    plugins: [],
};

export default config;
