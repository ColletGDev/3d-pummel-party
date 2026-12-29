/** Compact HUD/controls module. DOM-only; safe to mount beside a Three.js canvas. */

export const CONTROLS_SPEC = Object.freeze([
  { action: 'move', keys: ['W', 'A', 'S', 'D'], mobile: 'virtual stick', label: 'Move token' },
  { action: 'confirm', keys: ['Enter', 'Space'], mobile: 'tap', label: 'Confirm / roll' },
  { action: 'cancel', keys: ['Escape'], mobile: 'back button', label: 'Close menu' },
  { action: 'camera', keys: ['Q', 'E'], mobile: 'swipe', label: 'Rotate camera' },
  { action: 'menu', keys: ['Tab'], mobile: 'menu button', label: 'Open settings' }
]);

const css = `
.lp-hud{position:fixed;inset:12px;z-index:10;pointer-events:none;font:600 14px system-ui;color:#f8fafc}
.lp-panel{background:rgba(15,23,42,.84);border:1px solid rgba(255,255,255,.14);border-radius:14px;box-shadow:0 8px 30px #0005;backdrop-filter:blur(8px);padding:10px;pointer-events:auto}
.lp-top{display:flex;gap:8px;align-items:center;justify-content:space-between}.lp-stats{display:flex;gap:8px;flex-wrap:wrap}.lp-pill{padding:6px 9px;border-radius:9px;background:#ffffff12}.lp-button{border:0;border-radius:9px;padding:8px 11px;background:#334155;color:#fff;font-weight:700;cursor:pointer}.lp-button:active{transform:translateY(1px)}
.lp-bottom{position:absolute;left:0;right:0;bottom:0;display:flex;justify-content:space-between;align-items:end}.lp-controls{display:flex;gap:7px;align-items:end}.lp-stick{width:76px;height:76px;border:1px solid #ffffff33;border-radius:50%;background:#ffffff12}.lp-action{min-width:68px;background:#2563eb}.lp-settings{position:absolute;right:0;bottom:58px;width:min(320px,calc(100vw - 24px))}.lp-hidden{display:none!important}
@media(max-width:600px){.lp-hud{inset:8px;font-size:12px}.lp-top{align-items:start}.lp-bottom{bottom:4px}.lp-panel{padding:8px}}
`;

export function createHUD(options = {}) {
  const root = document.createElement('div');
  root.className = 'lp-hud';
  root.innerHTML = `<style>${css}</style>
    <div class="lp-top"><div class="lp-panel lp-stats"><span class="lp-pill" data-hud="round">Round 1</span><span class="lp-pill" data-hud="coins">Coins 0</span><span class="lp-pill" data-hud="fps">FPS --</span></div><button class="lp-button" data-action="settings">⚙ Settings</button></div>
    <div class="lp-panel lp-settings lp-hidden" data-hud="settings"><strong>Settings</strong><div style="margin-top:8px;display:grid;gap:8px"><label>Quality <select data-setting="quality"><option>Low</option><option>Balanced</option><option>High</option></select></label><label><input type="checkbox" data-setting="shake" checked> Screen shake</label><label><input type="checkbox" data-setting="sound" checked> Sound</label></div></div>
    <div class="lp-bottom"><div class="lp-controls"><div class="lp-stick" aria-label="Virtual joystick"></div><button class="lp-button lp-action" data-action="confirm">ROLL</button></div><div class="lp-panel" data-hud="hint">WASD / stick to move</div></div>`;
  (options.mount ?? document.body).appendChild(root);
  const settings = root.querySelector('[data-hud="settings"]');
  root.querySelector('[data-action="settings"]').addEventListener('click', () => settings.classList.toggle('lp-hidden'));
  root.addEventListener('change', (event) => options.onSettingChange?.(event.target.dataset.setting, event.target.checked ?? event.target.value));
  root.querySelector('[data-action="confirm"]').addEventListener('click', () => options.onAction?.('confirm'));
  return {
    element: root,
    update(values = {}) { for (const [key, value] of Object.entries(values)) { const node = root.querySelector(`[data-hud="${key}"]`); if (node) node.textContent = value; } },
    destroy() { root.remove(); }
  };
}
