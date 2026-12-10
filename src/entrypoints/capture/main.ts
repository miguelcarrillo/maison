import '@fontsource-variable/fraunces';
import '@fontsource-variable/dm-sans';
import { mount } from 'svelte';
import QuickCapture from '@/ui/QuickCapture.svelte';
import '../newtab/style.css';

mount(QuickCapture, { target: document.getElementById('app')!, props: { standalone: true, onclose: () => window.close() } });
