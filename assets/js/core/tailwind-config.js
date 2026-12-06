// Tailwind Play CDN config. Loaded right after cdn.tailwindcss.com.
// Guarded: if the CDN is unavailable the page renders unstyled, but without JS errors.
if (window.tailwind) tailwind.config = {
    darkMode: 'class',
    theme: {
        extend: {
            fontFamily: {
                sans: ['Inter', 'system-ui', 'sans-serif'],
                mono: ['JetBrains Mono', 'ui-monospace', 'monospace']
            }
        }
    }
};
