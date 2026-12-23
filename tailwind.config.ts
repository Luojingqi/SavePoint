import type { Config } from 'tailwindcss';

const config: Config = {
  darkMode: ['class'],
  content: [
    './pages/**/*.{js,ts,jsx,tsx,mdx}',
    './components/**/*.{js,ts,jsx,tsx,mdx}',
    './app/**/*.{js,ts,jsx,tsx,mdx}',
    './lib/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      fontFamily: {
        'pixel': ['"Fusion Pixel"', 'monospace'],
        'pixelHeading': ['"Fusion Pixel"', 'monospace'],
        'sans': ['"Fusion Pixel"', 'monospace'],
        'serif': ['"Fusion Pixel"', 'monospace'],
        'mono': ['"Fusion Pixel"', 'monospace'],
      },
      backgroundImage: {
        'gradient-radial': 'radial-gradient(var(--tw-gradient-stops))',
        'gradient-conic':
          'conic-gradient(from 180deg at 50% 50%, var(--tw-gradient-stops))',
      },
      borderRadius: {
        lg: 'var(--radius)',
        md: 'calc(var(--radius) - 2px)',
        sm: 'calc(var(--radius) - 4px)',
      },
      colors: {
        background: 'hsl(var(--background))',
        foreground: 'hsl(var(--foreground))',
        card: {
          DEFAULT: 'hsl(var(--card))',
          foreground: 'hsl(var(--card-foreground))',
        },
        popover: {
          DEFAULT: 'hsl(var(--popover))',
          foreground: 'hsl(var(--popover-foreground))',
        },
        primary: {
          DEFAULT: 'hsl(var(--primary))',
          foreground: 'hsl(var(--primary-foreground))',
        },
        secondary: {
          DEFAULT: 'hsl(var(--secondary))',
          foreground: 'hsl(var(--secondary-foreground))',
        },
        muted: {
          DEFAULT: 'hsl(var(--muted))',
          foreground: 'hsl(var(--muted-foreground))',
        },
        accent: {
          DEFAULT: 'hsl(var(--accent))',
          foreground: 'hsl(var(--accent-foreground))',
        },
        destructive: {
          DEFAULT: 'hsl(var(--destructive))',
          foreground: 'hsl(var(--destructive-foreground))',
        },
        border: 'hsl(var(--border))',
        input: 'hsl(var(--input))',
        ring: 'hsl(var(--ring))',
        pixel: {
          outline: 'hsl(var(--pixel-outline))',
          shadow: 'hsl(var(--shadow-color))',
        },
        chart: {
          '1': 'hsl(var(--chart-1))',
          '2': 'hsl(var(--chart-2))',
          '3': 'hsl(var(--chart-3))',
          '4': 'hsl(var(--chart-4))',
          '5': 'hsl(var(--chart-5))',
        },
      },
      boxShadow: {
        sm: '0 1px 2px 0 hsl(var(--shadow-color) / 0.4)',
        DEFAULT: '0 1px 3px 0 hsl(var(--shadow-color) / 0.38), 0 1px 2px -1px hsl(var(--shadow-color) / 0.32)',
        md: '0 4px 6px -1px hsl(var(--shadow-color) / 0.4), 0 2px 4px -2px hsl(var(--shadow-color) / 0.32)',
        lg: '0 10px 15px -3px hsl(var(--shadow-color) / 0.42), 0 4px 6px -4px hsl(var(--shadow-color) / 0.32)',
        xl: '0 20px 25px -5px hsl(var(--shadow-color) / 0.42), 0 8px 10px -6px hsl(var(--shadow-color) / 0.3)',
        '2xl': '0 25px 50px -12px hsl(var(--shadow-color) / 0.52)',
        inner: 'inset 0 2px 4px 0 hsl(var(--shadow-color) / 0.32)',
        none: 'none',
      },
      dropShadow: {
        sm: '0 1px 1px hsl(var(--shadow-color) / 0.3)',
        DEFAULT: [
          '0 1px 2px hsl(var(--shadow-color) / 0.34)',
          '0 1px 1px hsl(var(--shadow-color) / 0.28)',
        ],
        md: [
          '0 4px 3px hsl(var(--shadow-color) / 0.3)',
          '0 2px 2px hsl(var(--shadow-color) / 0.26)',
        ],
        lg: [
          '0 10px 8px hsl(var(--shadow-color) / 0.26)',
          '0 4px 3px hsl(var(--shadow-color) / 0.24)',
        ],
        xl: [
          '0 20px 13px hsl(var(--shadow-color) / 0.22)',
          '0 8px 5px hsl(var(--shadow-color) / 0.2)',
        ],
        '2xl': '0 25px 25px hsl(var(--shadow-color) / 0.24)',
        none: '0 0 transparent',
      },
      keyframes: {
        'accordion-down': {
          from: {
            height: '0',
          },
          to: {
            height: 'var(--radix-accordion-content-height)',
          },
        },
        'accordion-up': {
          from: {
            height: 'var(--radix-accordion-content-height)',
          },
          to: {
            height: '0',
          },
        },
      },
      animation: {
        'accordion-down': 'accordion-down 0.2s ease-out',
        'accordion-up': 'accordion-up 0.2s ease-out',
      },
    },
  },
  plugins: [require('tailwindcss-animate')],
};
export default config;
