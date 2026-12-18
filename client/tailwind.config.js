/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: { sans: ['"IBM Plex Sans"', 'system-ui', '-apple-system', 'Segoe UI', 'sans-serif'] },
      colors: {
        primary: '#2563EB',
        sidebar: '#0F172A',
        surface: '#F8FAFC',
        success: '#16A34A',
        warning: '#F59E0B',
        critical: '#DC2626',
        ink: '#1E293B',
      },
    },
  },
  plugins: [],
};
