import '@fontsource-variable/fraunces';
import '@fontsource-variable/dm-sans';
import { mount } from 'svelte';
import App from './App.svelte';
import './style.css';

mount(App, { target: document.getElementById('app')! });
