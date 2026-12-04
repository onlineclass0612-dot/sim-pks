import { defineConfig } from 'vite';
import laravel from 'laravel-vite-plugin';
import react from '@vitejs/plugin-react';

export default defineConfig({
    plugins: [
        laravel({
            input: 'resources/js/app.tsx',
            refresh: true,
        }),
        react(),
    ],
    build: {
        rollupOptions: {
            output: {
                manualChunks(id) {
                    if (!id.includes('node_modules')) return;
                    if (id.includes('recharts') || id.includes('d3-') || id.includes('victory-vendor')) {
                        return 'vendor-charts';
                    }
                    if (id.includes('leaflet')) {
                        return 'vendor-leaflet';
                    }
                    if (id.includes('@inertiajs') || id.includes('axios')) {
                        return 'vendor-inertia';
                    }
                    if (id.includes('react-dom') || id.includes('/react/') || id.includes('\\react\\')) {
                        return 'vendor-react';
                    }
                },
            },
        },
    },
});
