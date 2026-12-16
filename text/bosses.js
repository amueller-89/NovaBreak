// Names are reused on the selector, HUD, nameplates and scoreboards.
const BOSS_TEXT = {
  defeated: "{boss} defeated",

  oni: {
    name: "Oni-9",
    subtitle: "オニ・ナイン",
    title: "Core Overdrive",
    second: "CORE OVERDRIVE",
    intro: "TAP  J  TO RETURN CYAN ORBS",
    introTouch: "TAP PARRY TO RETURN CYAN ORBS",
    phase: "PHASE 02",
    danger: "!",
    roll: "DOUBLE-TAP   ← / →",
    spaceRoll: "SPACE   ROLL OUT",
    rollTouch: "ROLL OUT",
    parry: "J   PARRY",
    parryTouch: "PARRY",
    pulse: "PULSE"
  },

  vesper: {
    name: "Vesper",
    subtitle: "ヴェスパー",
    title: "The Mourning Bell",
    second: "COUNTERPOINT",
    phase: "PHASE 02    /    ECHO TWICE",
    listen: "LISTEN",
    ready: "READY",
    echo: "ECHO",
    firstEcho: "ECHO 1/2",
    secondEcho: "ECHO 2/2",
    clear: "CLEAR",
    miss: "MISS",
    break: "LENS BREAK"
  },

  redline: {
    name: "Redline",
    subtitle: "レッドライン",
    title: "The Last Express",
    second: "SWITCHBACK",
    intro: "MOVE TO CYAN     DOUBLE-TAP W / S TO ROLL",
    spaceIntro: "W / S   MOVE TO CYAN      SPACE   ROLL ONE TRACK",
    introTouch: "MOVE TO THE CYAN TRACK",
    phase: "PHASE  02",
    phaseHint: "MOVE TO CYAN     +     J   J   ·   J   J   ·",
    jump: "W / S  TO CYAN     +     J   J   ·   J   J   ·",
    phaseTouch: "MOVE TO CYAN   /   PARRY IN PAIRS",
    danger: "DANGER",
    clear: "CLEAR",
    overpass: "OVERPASS",
    up: "↑  MOVE UP",
    down: "↓  MOVE DOWN",
    safe: "ON TRACK",
    pairs: "TAP IN PAIRS",
    crossing: "CROSSING   {number} / {total}     STAY ON CYAN",
    fans: "DODGE   /   PARRY THE FANS"
  },

  deadair: {
    name: "Dead Air",
    subtitle: "デッド・エア",
    title: "The Pirate Broadcaster",
    second: "SECOND SET",
    intro: "PARRY CYAN    /    DODGE RED    /    SNAP SWITCHES TV",
    phase: "PHASE 02",
    jump: "PARRY CYAN   /   DODGE RED   /   SNAP SWITCHES TV",
    stations: ["TIDAL", "NEON", "VOLT"],
    live: "LIVE",
    next: "NEXT",
    snap: "SNAP!",
    currentStation: "{number}   {station}",
    nextStation: "NEXT   {number}   {station}",
    hint: "PARRY CYAN / DODGE RED",
    onAir: "ON AIR"
  }
};
if(typeof module!=='undefined')module.exports=BOSS_TEXT;
