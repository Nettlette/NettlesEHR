/**
 * Below are the colors that are used in the app. The colors are defined in the light and dark mode.
 * There are many other ways to style your app. For example, [Nativewind](https://www.nativewind.dev/), [Tamagui](https://tamagui.dev/), [unistyles](https://unistyl.es/), etc.
 */

import '@/global.css';

import { Platform } from 'react-native';

/** The app's color palette. Use these (or the roles in Colors below) instead of hex codes. */
export const Palette = {
  darkGreen: '#003300',
  mediumGreen: '#008000',
  lightGreen: '#66FF33',
  paleGreen: '#CCFF99',
  blue: '#0000FF',
  yellow: '#FFFF00',
  red: '#FF0000',
  darkRed: '#990000',
  lightRed: '#FFCCCC',
  black: '#000000',
  white: '#FFFFFF',
  grey: '#ADADAD',
  lightGrey: '#E6E6E6',
  purple: '#6F2DA8',
} as const;

/** Main action color (buttons, selected tabs and chips) and the text drawn on it. */
export const Accent = { background: Palette.mediumGreen, text: Palette.white } as const;
/** Destructive actions and error messages. */
export const Danger = { background: Palette.red, text: Palette.white } as const;
/** Confirmation banners, e.g. "Password changed successfully". */
export const Success = { background: Palette.paleGreen, text: Palette.darkGreen } as const;
/** General warnings that must stand out. */
export const Warning = { background: Palette.yellow, text: Palette.black } as const;
/** Allergy badges. The border keeps light red visible on pale-green cards. */
export const Allergy = { background: Palette.lightRed, text: Palette.darkRed, border: Palette.darkRed } as const;

/** Colors that differ between light and dark mode. */
export const Colors = {
  light: {
    text: Palette.black,
    background: Palette.white,
    backgroundElement: Palette.paleGreen, // cards, inputs, unselected chips
    backgroundSelected: Palette.lightGreen, // highlights
    backgroundMuted: Palette.lightGrey, // "Signed in" banner, patient list rows
    border: Palette.grey, // divider lines and outlines
    textSecondary: Palette.darkGreen,
    link: Palette.blue,
    accentText: Palette.mediumGreen, // selected tab labels and icons
  },
  dark: {
    text: Palette.white,
    background: Palette.black,
    backgroundElement: Palette.darkGreen,
    backgroundSelected: Palette.mediumGreen,
    backgroundMuted: Palette.darkGreen, // white text is unreadable on grey, so grey is the outline here
    border: Palette.grey,
    textSecondary: Palette.grey,
    link: Palette.lightGreen, // blue is unreadable on black
    accentText: Palette.lightGreen, // medium green is too dim on black
  },
} as const;

export type ThemeColor = keyof typeof Colors.light & keyof typeof Colors.dark;

export const Fonts = Platform.select({
  ios: {
    /** iOS `UIFontDescriptorSystemDesignDefault` */
    sans: 'system-ui',
    /** iOS `UIFontDescriptorSystemDesignSerif` */
    serif: 'ui-serif',
    /** iOS `UIFontDescriptorSystemDesignRounded` */
    rounded: 'ui-rounded',
    /** iOS `UIFontDescriptorSystemDesignMonospaced` */
    mono: 'ui-monospace',
  },
  default: {
    sans: 'normal',
    serif: 'serif',
    rounded: 'normal',
    mono: 'monospace',
  },
  web: {
    sans: 'var(--font-display)',
    serif: 'var(--font-serif)',
    rounded: 'var(--font-rounded)',
    mono: 'var(--font-mono)',
  },
});

export const Spacing = {
  half: 2,
  one: 4,
  two: 8,
  three: 16,
  four: 24,
  five: 32,
  six: 64,
} as const;

export const BottomTabInset = Platform.select({ ios: 50, android: 80 }) ?? 0;
export const MaxContentWidth = 800;
