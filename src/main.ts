import { start } from './game/game';

const app = document.querySelector<HTMLElement>('#app');
if (app === null) throw new Error('Missing #app in index.html');
const canvas = document.createElement('canvas');
app.append(canvas);
start(canvas);