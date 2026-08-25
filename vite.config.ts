import tailwindcss from '@tailwindcss/vite';
import { sveltekit } from '@sveltejs/kit/vite';
import { defineConfig } from 'vite';
import type { KitConfig } from '@sveltejs/kit';
import type { SvelteConfig } from '@sveltejs/vite-plugin-svelte';

export const svelteConfig: KitConfig & SvelteConfig = {
  alias: {
    $types: 'src/lib/types',
  },
  compilerOptions: {
    // Force runes mode for the project, except for libraries. Can be removed in svelte 6.
    runes: ({ filename }) => filename.split(/[/\\]/).includes('node_modules') ? undefined : true,
  },
}
export default defineConfig({
  plugins: [
    tailwindcss(),
    sveltekit(svelteConfig),
  ],
});
