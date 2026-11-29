// Ember Clash — deterministic screenshot poses. ?shot=start|play|end freezes
// the game in a staged moment so the screenshots are real renders of the
// game's own code, taken the same way every run.
export function shotFromURL() {
  const q = new URLSearchParams(window.location.search);
  return q.get('shot');
}

export function applyShot(game, name) {
  const [a, b] = game.fighters;
  game.frozen = true;
  if (name === 'start') {
    game.state = 'title';
    game.round = 1;
    game.timer = 60;
    a.reset(430, 1);
    b.reset(850, -1);
    a.state = 'idle';
    b.state = 'idle';
  } else if (name === 'play') {
    game.state = 'fight';
    game.round = 2;
    game.timer = 42;
    a.wins = 1;
    b.wins = 0;
    a.reset(600, 1);
    b.reset(770, -1);
    a.health = 70;
    b.health = 55;
    a.meter = 62;
    b.meter = 40;
    // Ember mid heavy-cross, arm fully out; Tide blocking with a fresh spark.
    a.state = 'attack';
    a.move = 'heavy';
    a.stateT = 12;
    a.moveHit = true;
    b.state = 'block';
    b.crouching = false;
    game.world.addSpark(724, 500, '#ffd23e', 18);
    game.world.addSpark(724, 500, '#9fd8ff', 10);
    game.world.addFloater(760, 430, '9', '#ffd23e');
  } else if (name === 'end') {
    game.state = 'matchEnd';
    game.round = 2;
    game.timer = 0;
    a.wins = 2;
    b.wins = 0;
    a.reset(480, 1);
    b.reset(840, -1);
    b.health = 0;
    b.state = 'ko';
    b.stateT = 90;
    b.koT = 90;
    a.state = 'win';
    a.stateT = 60;
    game.matchWinner = a;
    game.world.addSpark(840, 560, '#ffd23e', 14);
  }
  game.banner = null;
}
