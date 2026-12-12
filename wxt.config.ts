import { defineConfig } from 'wxt';

// See https://wxt.dev/api/reference/wxt/interfaces/inlineconfig.html
export default defineConfig({
  outDir:
    process.platform === 'linux'
      ? '/mnt/c/Users/CTEscalo/Documents/Projects/linkpause/dist-chrome'
      : 'dist-chrome',
  outDirTemplate: '.',
  manifest: {
    name: 'LinkPause',
    description:
      'See where email links really go before they open. Every link and button in Gmail waits for your OK.',
    permissions: ['storage'],
    host_permissions: ['https://mail.google.com/*'],
    commands: {
      'toggle-protection': {
        suggested_key: {
          default: 'Alt+Shift+L',
        },
        description: 'Turn LinkPause on or off',
      },
    },
    action: {
      default_title: 'LinkPause',
    },
  },
});
