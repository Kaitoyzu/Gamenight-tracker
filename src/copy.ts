import type { TimeOfDay } from './domain/nightMoment';

const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const TIMES_OF_DAY: Record<TimeOfDay, string> = { morning: 'morning', noon: 'noon', afternoon: 'afternoon', evening: 'evening' };

/**
 * All custom texts of the app, grouped as `area.element` (issue #6). Labels are named after the job of
 * a text, not its wording, so they survive a rewrite. A text used on several screens exists only once,
 * in `common` if it belongs to no single screen. Texts with values are functions.
 * Generic words (Cancel, Close, Save changes) stay in the components.
 */
export const copy = {
  app: {
    name: 'Boards & Burrows', // the browser tab title in index.html is a second copy
  },

  common: {
    unnamedNight: 'Another long chase', // stands in for the name of a night without one, also the example in the empty name field
    played: '✓ played',
    unknownGame: 'Unknown game',
    loading: 'Burrowing…',
    editNight: (name: string) => `Edit chase ${name}`,
    remove: (name: string) => `Remove ${name}`, // screen readers: the × on a chip
  },

  /** Start screen */
  home: {
    subtitle: 'Only one can be the longest. Will it be you?', // has to fit on one line at 1280 px
    start: 'Enter the burrow', // keep it short: the moon sits at the right of the button
    startBlocked: 'There is still a chase in progress, finish it to start a new one.', // why the button is disabled
    resume: 'Resume chase',
    historyTitle: 'Past chases',
    historyEmpty: 'No chases yet. Time to hunt!',
    export: 'Export history (JSON)',
  },

  /** Table of past nights on the start screen */
  history: {
    columns: {
      date: 'Date',
      night: 'Chase',
      place: 'Place',
      players: 'Contenders',
      games: 'Games',
      winner: 'Top Dog',
      edit: 'Edit', // screen readers: the column with the pencils
    },
    running: 'The chase is on',
    noGames: 'No games',
    showAll: (count: number) => `Show all ${count} chases`,
  },

  /** Night in progress */
  night: {
    addResult: 'Manually add game result',
    finish: 'Leave burrow',
    empty: 'No games yet. Time to play!', // in place of the leaderboard
    gamesTitle: 'Game history',
    gamesEmpty: 'No games yet', // in place of the list of results
    poolTitle: 'Game stash',
    poolLeft: (left: number, total: number) => `${left} of ${total} left to dig up`,
    poolEmpty: 'The stash is empty.',
    spin: 'Sniff out next game',
    playLast: 'Start final game',
    poolDone: 'No games left :(', // on the disabled button, also when the stash is empty
    editResult: (game: string) => `Edit result of ${game}`,
  },

  /** New night */
  newNight: {
    title: 'New Chase',
    intro: 'Set up the chase and get ready for a fun time!',
    /** Filled in as the name of a new night. `weekday` as in Date.getDay(): 0 is Sunday. */
    suggestedName: (weekday: number, timeOfDay: TimeOfDay) => `${WEEKDAYS[weekday]} ${TIMES_OF_DAY[timeOfDay]} chase`,
    poolTitle: 'Game stash',
    poolIntro: 'Which games will you challenge? You can change this later.',
    start: 'Start chasing',
    tooFewPlayers: 'Add at least two players.', // why the button is disabled
  },

  /** Fields of a night, shared by the new-night and edit-night screens */
  nightForm: {
    name: 'Name',
    location: 'Place',
    locationExample: 'Dackel WG', // also filled in as the place of a new night
    player: 'Add contenders',
    playerExample: 'Type a name, press enter',
    knownPlayers: 'Past contenders',
    date: 'Date',
    dateFormat: '(DD.MM.YYYY)', // behind the label, not bold
    dateExample: 'DD.MM.YYYY',
    dateInvalid: 'Wrong format',
  },

  /** Editor of the game pool, shared by the new-night screen and the night in progress */
  pool: {
    add: 'Add game',
    addExample: 'Type a game, press enter',
    knownGames: 'Past games',
  },

  /** Add or edit a game result */
  result: {
    addTitle: 'Add game result',
    editTitle: 'Edit game result',
    intro: 'Pick the game, then set points per player.',
    game: 'Select game',
    gameExample: 'e.g. Hitster Rock!',
    fromPool: 'From the stash:',
    makeTeams: 'Form packs',
    minus: (player: string) => `Minus for ${player}`, // screen readers
    plus: (player: string) => `Plus for ${player}`, // screen readers
    save: 'Save',
    delete: 'Delete', // button on the screen and in the pop-up
    deleteTitle: 'Delete this result?',
    /** The name of the game stands in bold between the two parts. */
    deleteBody: (scores: string) => ({
      before: 'The result of ',
      after: ` (${scores}) will be deleted and the standings recalculated. This cannot be undone.`,
    }),
  },

  /** Summary of a finished night */
  summary: {
    winner: 'Top Dog', // above the name of the winner
    noWinner: 'No winner yet',
    stats: (points: number, games: number) => `${points} points · ${games} ${games === 1 ? 'game' : 'games'}`,
    standingsTitle: 'Final standings',
    gamesTitle: 'Games played',
    gamesEmpty: 'No games played :( Chase failed!',
    home: 'Back home',
  },

  /** Edit night, running or finished. The fields are in `nightForm`. */
  editNight: {
    title: 'Edit chase',
    /** The name of the night stands in bold between the two parts. */
    intro: {
      before: 'Fix the details of ',
      after: '. New players start with 0 points in games already played.',
    },
    tooFewPlayers: 'A chase needs at least two players.', // why saving is disabled
    losesScores: (names: string) => `Saving removes the scores of ${names}.`,
    reopen: 'Re-enter the burrow',
    reopenHint: 'Re-entering lets you add games again.',
    reopenBlocked: 'There is still a chase in progress, finish it to re-enter this one.', // why the button is disabled
    running: 'The chase is still on!',
    removeTitle: (count: number) => (count === 1 ? 'Remove contender?' : 'Remove contenders?'),
    /** Follows the names of the removed players, which stand in bold. */
    removeBody: (count: number) =>
      ` already ${count === 1 ? 'has' : 'have'} accumulated points. Their scores for this chase will be removed and the standings and winner recalculated.`,
    removeConfirm: 'Remove and save',
  },

  /** Deleting a night, with its pop-up */
  deleteNight: {
    button: 'Delete', // button on the screen and in the pop-up
    label: (name: string) => `Delete chase ${name}`, // screen readers: the button on the screen
    title: 'Delete this chase?',
    /** Reads: name of the night (bold), `middle`, `games` (bold), `after`. */
    body: {
      middle: ' will be deleted together with ',
      games: (count: number) => `${count} ${count === 1 ? 'game' : 'games'}`,
      after: '. This cannot be undone.',
    },
  },

  /** The wheel itself, shared by the game wheel and the team wheel */
  wheel: {
    spin: 'Spin',
    spinning: 'Spinning…',
    again: 'Spin again',
    label: (names: string[]) => `Wheel with ${names.join(', ')}`, // screen readers
  },

  /** Pop-up that draws the next game */
  gameWheel: {
    title: 'What will be our next game?',
    result: "Fate's choice", // above the drawn game
    use: 'Take it on',
  },

  /** Pop-up that draws the teams */
  teams: {
    title: 'Form packs',
    who: 'Who takes part?',
    count: 'Number of packs',
    split: (players: number, sizes: number[]) => `${players} players: ${sizes.join(' + ')}`,
    tooFewPlayers: 'Choose at least three contenders.', // why the button is disabled
    start: 'Let fate decide',
    firstSpin: 'Spin to draw the first contender.',
    spinNext: 'Spin next',
    drawn: (name: string, team: number) => `${name} → Pack ${team}`,
    team: (team: number) => `Pack ${team}`, // also the tag behind a name on the result screen
    resultTitle: 'Packs',
    // Screen readers
    fewer: 'Fewer packs',
    more: 'More packs',
    openPlace: 'open place',
    joins: (name: string, team: number) => `${name} joins Pack ${team}`,
    members: (team: number, names: string[]) => `Pack ${team}: ${names.join(', ')}`,
  },

  /** Causes of failed loading and saving. The server adds its own technical messages. */
  errors: {
    loadTitle: "Can't reach the kennel.",
    loadBody: (reason: string) => `${reason}. Check that the server is running and the network is up.`,
    offline: 'Server not reachable',
    server: (code: number) => `Server error ${code}`,
    loadFailed: 'Loading failed',
    legacyImport: 'Old browser data is unreadable and was not imported',
  },

  /** Banner at the bottom when saving fails */
  sync: {
    waiting: (count: number, retrying: boolean) =>
      `${count} ${count === 1 ? 'change' : 'changes'} not saved yet${retrying ? ', retrying automatically' : ''}. Your scores are kept on this screen.`,
    refused: (count: number) =>
      `The server refused ${count} ${count === 1 ? 'change' : 'changes'}. Discard ${count === 1 ? 'it' : 'them'}, or retry once the problem is fixed.`,
    /** Names a refused change in the list */
    change: {
      player: (name: string) => `Player “${name}”`,
      boardGame: (name: string) => `Game “${name}”`,
      night: (name: string) => `Chase “${name}”`,
      result: (game: string) => `Result for “${game}”`,
      resultUnknownGame: 'Game result',
      deleteNight: 'Deleting a chase',
      deleteResult: 'Deleting a game result',
    },
  },
};
