/**
 * Original low-poly, procedural Three.js-friendly game assets.
 * Requires a Three.js namespace passed to each factory (no global import).
 */

export const PLAYER_COLORS = Object.freeze([
  '#ff6b5f', '#4da3ff', '#ffd166', '#72d572',
  '#b884ff', '#ff8f3d', '#42d6c5', '#f36fc2'
]);

export const TILE_TYPES = Object.freeze({
  START: 'start', COIN: 'coin', TRAP: 'trap', BOOST: 'boost', EVENT: 'event', GOAL: 'goal'
});

function material(THREE, color, roughness = 0.82) {
  return new THREE.MeshStandardMaterial({ color, roughness, flatShading: true });
}

export function createPlayerToken(THREE, color = PLAYER_COLORS[0], options = {}) {
  const group = new THREE.Group();
  const body = new THREE.Mesh(
    new THREE.CapsuleGeometry(options.radius ?? 0.32, options.height ?? 0.62, 4, 8),
    material(THREE, color)
  );
  body.position.y = 0.55;
  const visor = new THREE.Mesh(
    new THREE.SphereGeometry(0.22, 8, 4, 0, Math.PI * 2, 0, Math.PI * 0.52),
    material(THREE, '#172033', 0.45)
  );
  visor.scale.set(1.05, 0.72, 0.5);
  visor.position.set(0, 0.66, 0.24);
  const shadow = new THREE.Mesh(
    new THREE.CircleGeometry(0.44, 8),
    new THREE.MeshBasicMaterial({ color: '#000000', transparent: true, opacity: 0.2 })
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.012;
  group.add(body, visor, shadow);
  group.userData = { kind: 'player-token', color };
  return group;
}

export function createBoardTile(THREE, type = TILE_TYPES.COIN, options = {}) {
  const colors = {
    [TILE_TYPES.START]: '#58d68d', [TILE_TYPES.COIN]: '#f5c542',
    [TILE_TYPES.TRAP]: '#e45f62', [TILE_TYPES.BOOST]: '#52b7ff',
    [TILE_TYPES.EVENT]: '#b884ff', [TILE_TYPES.GOAL]: '#ff9f43'
  };
  const group = new THREE.Group();
  const base = new THREE.Mesh(
    new THREE.CylinderGeometry(options.radius ?? 0.72, options.radius ?? 0.78, 0.18, 6),
    material(THREE, colors[type] ?? '#9aa4b2')
  );
  base.position.y = 0.09;
  const mark = new THREE.Mesh(
    new THREE.CylinderGeometry(0.24, 0.24, 0.035, 6),
    material(THREE, '#ffffff', 0.65)
  );
  mark.position.y = 0.2;
  group.add(base, mark);
  group.userData = { kind: 'board-tile', tileType: type };
  return group;
}

export function createLowPolyTree(THREE, options = {}) {
  const group = new THREE.Group();
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.16, 0.75, 5), material(THREE, '#8b5a3c'));
  trunk.position.y = 0.38;
  const crown = new THREE.Mesh(new THREE.ConeGeometry(options.radius ?? 0.52, options.height ?? 1.25, 6), material(THREE, options.color ?? '#4aa564'));
  crown.position.y = 1.25;
  group.add(trunk, crown);
  group.userData = { kind: 'low-poly-tree' };
  return group;
}

export function createCoin(THREE, options = {}) {
  const coin = new THREE.Mesh(
    new THREE.CylinderGeometry(options.radius ?? 0.18, options.radius ?? 0.18, 0.055, 8),
    material(THREE, '#ffd166', 0.35)
  );
  coin.rotation.x = Math.PI / 2;
  coin.userData = { kind: 'coin', value: options.value ?? 1 };
  return coin;
}

export function createArena(THREE, options = {}) {
  const group = new THREE.Group();
  const floor = new THREE.Mesh(new THREE.CircleGeometry(options.radius ?? 8, 12), material(THREE, '#263b4a'));
  floor.rotation.x = -Math.PI / 2;
  const rim = new THREE.Mesh(new THREE.TorusGeometry(options.radius ?? 8, 0.12, 4, 12), material(THREE, '#5eead4'));
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 0.04;
  group.add(floor, rim);
  group.userData = { kind: 'arena' };
  return group;
}
