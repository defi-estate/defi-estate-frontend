import type { Preview } from '@storybook/nextjs';
import '../src/app/globals.css';

/**
 * Loads the design tokens and adds a toolbar switch between the dark (default)
 * and light themes, applied the same way the app does: <html data-theme>.
 */
const preview: Preview = {
  globalTypes: {
    theme: {
      description: 'Color theme',
      toolbar: {
        title: 'Theme',
        icon: 'mirror',
        items: [
          { value: 'dark', title: 'Dark' },
          { value: 'light', title: 'Light' },
        ],
        dynamicTitle: true,
      },
    },
  },
  initialGlobals: { theme: 'dark' },
  decorators: [
    (Story, context) => {
      document.documentElement.dataset.theme = context.globals.theme ?? 'dark';
      return <Story />;
    },
  ],
  parameters: {
    a11y: { test: 'error' },
    layout: 'centered',
  },
};

export default preview;
