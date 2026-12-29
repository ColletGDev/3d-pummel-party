# Low-poly asset pack

Original procedural helpers for a Three.js-compatible party board game. The modules do not import or require Three.js globally: pass the `THREE` namespace to each factory so the host can choose its own build/version.

```js
import { createPlayerToken, createBoardTile, TILE_TYPES } from './assets.js';
import { createHUD } from './hud.js';

scene.add(createPlayerToken(THREE, '#4da3ff'));
scene.add(createBoardTile(THREE, TILE_TYPES.BOOST));
const hud = createHUD({ onAction: action => console.log(action) });
hud.update({ round: 'Round 2', coins: 'Coins 12', fps: 'FPS 60' });
```

The asset factories intentionally use low segment counts and flat shading for mobile-friendly rendering. The HUD is DOM-based and includes responsive controls plus a Settings button.
