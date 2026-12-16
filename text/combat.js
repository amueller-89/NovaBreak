const HUD = {
  pilot: "PILOT",
  infiniteHealth: "∞ HP",
  oneHit: "{hits} HIT",
  manyHits: "{hits} HITS",
  burn: "RED  /  DODGE ONLY",
  phase: "PHASE {phase} / 02",
  phaseJump: "PHASE {phase}",
  move: "WASD   MOVE",
  pause: "ESC   PAUSE",
  chain: "{count}  CHAIN",

  // Action bar, touch buttons and combat feedback
  keys: { parry: "J", roll: "SPACE", redirect: "K", vault: "L" },
  actions: { parry: "PARRY", roll: "ROLL", redirect: "REDIRECT", vault: "VAULT" },
  touch: { parry: "Parry", roll: "Roll", redirect: "Redirect", vault: "Vault" },
  feedback: { perfect: "PERFECT", parry: "PARRY", redirect: "REDIRECT", vault: "VAULT" },
  prompt: "{key}  {action}",
  ring: { parry: "J", redirect: "K", touchParry: "P", touchRedirect: "R", miss: "×" }
};
