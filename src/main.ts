import './style.css';
import { BlenderApp } from './scene/BlenderApp';
import { BlenderHUD } from './ui/BlenderHUD';

const canvasContainer = document.getElementById('canvas-container');
const hudRoot = document.getElementById('hud-root');

if (!canvasContainer || !hudRoot) {
  throw new Error('Missing #canvas-container or #hud-root mount elements.');
}

const app = new BlenderApp(canvasContainer);
const hud = new BlenderHUD(hudRoot, app);

window.addEventListener('beforeunload', () => {
  hud.dispose();
  app.dispose();
});
