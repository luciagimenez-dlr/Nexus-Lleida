// Game-level tunables. Override per game via createState(model, seed, config).
export const MEMORY_SIZE = 5;

export const GAME_CONFIG = {
  actionsPerRound: 3,
  // true: the round closes itself when its actions run out; false: the UI must
  // call endRound() and further decisions are rejected with 'round_limit'.
  autoEndRound: true,
  maxRounds: 12, // null disables the round limit
  winTier: 'G4', // null disables the tier victory
  winCityAbove: null, // e.g. 650: G4 only wins with a happy enough city
  loseCityBelow: null, // e.g. 250: city overall below this loses
  // Debates fire on polarization; also every N turns when set (e.g. 4). null: polarization only.
  debateEveryNTurns: null,
};
