import { defineConfig } from 'wxt';

export default defineConfig({
  srcDir: 'src',
  modules: ['@wxt-dev/module-svelte'],
  manifest: {
    name: 'Maison',
    description: 'Tu punto de entrada diario: calendario, cards y capturas.',
    permissions: ['storage', 'unlimitedStorage', 'tabs', 'alarms', 'notifications'],
  },
});
