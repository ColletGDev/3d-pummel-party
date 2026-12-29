import test from 'node:test';
import assert from 'node:assert/strict';
import { PartyGame, LocalTransport, PHASES } from './core.js';

test('same seed produces the same turn and minigame target', () => {
  const a = new PartyGame({ seed: 42 }), b = new PartyGame({ seed: 42 });
  for (const game of [a, b]) { game.dispatch({ type: 'join', playerId: 'a', name: 'A' }); game.dispatch({ type: 'join', playerId: 'b', name: 'B' }); game.dispatch({ type: 'start' }); }
  assert.deepEqual(a.dispatch({ type: 'roll', playerId: 'a' }).state, b.dispatch({ type: 'roll', playerId: 'a' }).state);
});

test('local transport runs a complete minigame turn', () => {
  const transport = new LocalTransport(new PartyGame({ seed: 4 })); const events = [];
  transport.onEvent(e => events.push(e.type));
  for (const id of ['a', 'b']) transport.send({ type: 'join', playerId: id, name: id });
  transport.send({ type: 'start' }); transport.send({ type: 'roll', playerId: 'a' }); transport.send({ type: 'minigame.ready', playerId: 'a' });
  const target = transport.game.state.minigame.target; transport.send({ type: 'minigame.action', playerId: 'a', value: target });
  assert.equal(transport.game.state.phase, PHASES.RESULTS); assert.ok(events.includes('minigame.updated'));
});

test('turn ownership is enforced', () => {
  const game = new PartyGame(); game.dispatch({ type: 'join', playerId: 'a' }); game.dispatch({ type: 'join', playerId: 'b' }); game.dispatch({ type: 'start' });
  assert.throws(() => game.dispatch({ type: 'roll', playerId: 'b' }), /turn/);
});
