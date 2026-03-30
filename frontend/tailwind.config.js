/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        primary: "#0F172A", // Xanh đen đậm (Background Intro)
        secondary: "#1E293B", // Xanh đen nhạt (Card/Panel)
        accent: "#38BDF8",  // Xanh Cyber (Nút bấm/Hiệu ứng)
        danger: "#EF4444",  // Đỏ (Cảnh báo bạo lực)
        success: "#22C55E", // Xanh lá (An toàn)
      },
      fontFamily: {
        sans: ['Inter', 'sans-serif'], // Font hiện đại
      }
    },
  },
  plugins: [],
}