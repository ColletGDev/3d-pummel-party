// Deterministic, transport-agnostic party-game rules.
export const PHASES = Object.freeze({ LOBBY: 'lobby', BOARD: 'board', MINIGAME: 'minigame', RESULTS: 'results', FINISHED: 'finished' });

function clone(value) { return JSON.parse(JSON.stringify(value)); }
function assert(condition, message) { if (!condition) throw new Error(message); }

export class SeededRng {
  constructor(seed = 1) { this.state = (Number(seed) >>> 0) || 1; }
  next() { this.state = (1664525 * this.state + 1013904223) >>> 0; return this.state / 0x100000000; }
  int(max) { return Math.floor(this.next() * max); }
}

export class PartyGame {
  constructor({ seed = 1, maxRounds = 5 } = {}) {
    this.rng = new SeededRng(seed); this.maxRounds = maxRounds; this.seq = 0;
    this.state = { phase: PHASES.LOBBY, round: 0, currentPlayer: null, players: {}, minigame: null, winner: null };
  }
  snapshot() { return clone(this.state); }
  dispatch(command) {
    const before = this.snapshot();
    switch (command.type) {
      case 'join': return this.join(command);
      case 'start': return this.start();
      case 'roll': return this.roll(command.playerId);
      case 'minigame.ready': return this.ready(command.playerId);
      case 'minigame.action': return this.action(command.playerId, command.value);
      case 'nextRound': return this.nextRound();
      default: throw new Error(`Unknown command: ${command.type}`);
    }
  }
  event(type, data = {}) { return { id: ++this.seq, type, state: this.snapshot(), ...clone(data) }; }
  join({ playerId, name }) {
    assert(this.state.phase === PHASES.LOBBY, 'Game has already started');
    assert(playerId && !this.state.players[playerId], 'Player id is unavailable');
    assert(Object.keys(this.state.players).length < 4, 'Room is full');
    this.state.players[playerId] = { id: playerId, name: String(name || 'Player').slice(0, 20), coins: 0, stars: 0, ready: false, eliminated: false };
    return this.event('player.joined', { playerId });
  }
  start() {
    assert(this.state.phase === PHASES.LOBBY, 'Game is not in lobby');
    assert(Object.keys(this.state.players).length >= 2, 'At least two players are required');
    this.state.phase = PHASES.BOARD; this.state.round = 1;
    this.state.currentPlayer = Object.keys(this.state.players)[0];
    return this.event('game.started');
  }
  roll(playerId) {
    assert(this.state.phase === PHASES.BOARD, 'Board turn is not active');
    assert(playerId === this.state.currentPlayer, 'It is not this player’s turn');
    const steps = 1 + this.rng.int(6), player = this.state.players[playerId];
    player.coins += steps;
    this.state.phase = PHASES.MINIGAME;
    this.state.minigame = { kind: 'signal-sprint', target: 3 + this.rng.int(4), ready: [], scores: {}, winner: null };
    return this.event('minigame.started', { playerId, steps });
  }
  ready(playerId) {
    this.assertParticipant(playerId); this.state.minigame.ready.push(playerId);
    return this.event('minigame.ready', { playerId });
  }
  action(playerId, value) {
    this.assertParticipant(playerId); const game = this.state.minigame;
    assert(game.ready.includes(playerId), 'Player must ready up first');
    const score = Math.max(0, Math.min(game.target, Number(value) || 0));
    game.scores[playerId] = Math.max(game.scores[playerId] || 0, score);
    if (score >= game.target) { game.winner = playerId; this.state.players[playerId].coins += 5; this.state.phase = PHASES.RESULTS; }
    return this.event('minigame.updated', { playerId, score, complete: Boolean(game.winner) });
  }
  nextRound() {
    assert(this.state.phase === PHASES.RESULTS, 'Minigame has not ended');
    const ids = Object.keys(this.state.players), index = ids.indexOf(this.state.currentPlayer);
    if (this.state.round >= this.maxRounds) { this.state.phase = PHASES.FINISHED; this.state.winner = ids.sort((a, b) => this.state.players[b].coins - this.state.players[a].coins)[0]; return this.event('game.finished'); }
    this.state.round++; this.state.phase = PHASES.BOARD; this.state.currentPlayer = ids[(index + 1) % ids.length]; this.state.minigame = null;
    return this.event('round.started');
  }
  assertParticipant(id) { assert(this.state.phase === PHASES.MINIGAME, 'Minigame is not active'); assert(this.state.players[id], 'Unknown player'); }
}

export class LocalTransport {
  constructor(game = new PartyGame()) { this.game = game; this.listeners = new Set(); }
  onEvent(listener) { this.listeners.add(listener); return () => this.listeners.delete(listener); }
  send(command) { const event = this.game.dispatch(command); for (const listener of this.listeners) listener(event); return event; }
}

// Adapter for browser WebSocket/server WebSocket implementations. The game rules stay server-authoritative.
export function attachWebSocket(socket, game) {
  const send = event => socket.send(JSON.stringify(event));
  const onMessage = raw => { try { send(game.dispatch(JSON.parse(raw.data ?? raw))); } catch (error) { socket.send(JSON.stringify({ type: 'error', message: error.message })); } };
  socket.addEventListener?.('message', onMessage); socket.on?.('message', onMessage);
  return () => { socket.removeEventListener?.('message', onMessage); socket.off?.('message', onMessage); };
}
