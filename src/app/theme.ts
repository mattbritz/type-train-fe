import { definePreset } from '@primeuix/themes';
import Material from '@primeuix/themes/material';

/**
 * Material preset with a Material "Purple" primary palette, approximating the
 * old PrimeNG 12 `md-dark-deeppurple` theme (dark primary color #CE93D8).
 */
export const TypeTrainTheme = definePreset(Material, {
    semantic: {
        primary: {
            50: '#f3e5f5',
            100: '#e1bee7',
            200: '#ce93d8',
            300: '#ba68c8',
            400: '#ab47bc',
            500: '#9c27b0',
            600: '#8e24aa',
            700: '#7b1fa2',
            800: '#6a1b9a',
            900: '#4a148c',
            950: '#2e0b5a',
        },
    },
});
