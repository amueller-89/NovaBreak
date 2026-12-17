// How to Play. Edit the words in double quotes. The order here follows the page.
const MANUAL = {
  title: "How to play",
  subtitle: "Combat manual",

  opening: "Return attacks to deal damage.",
  warning: "",
  healing: "Health refills between phases.",
  infiniteHealth: "Infinite health is on. Hits count without costing hearts.",

  // The last sentence changes when you open the manual during a fight.
  tips: {
    general: "Story Mode adds rhythm previews to the first two fights. Dark slots are rests.",
    vesper: [
      "Echo the melody after two counts of rest.",
     // "Echo twice. Rest two counts before each Echo."
    ],
    redline: "Keep tapping in pairs while moving to cyan. Roll up or down one lane and parry mid-roll.",
    deadair: "Only the LIVE TV can hit you. Hollow shots turn solid when Dead Air snaps to their channel."
  },

  move: {
    key: "WASD",
    name: "Move",
    keyboard: "Move with WASD or the arrow keys.",
    touch: "Drag anywhere to steer.",
    hitbox: "The gray outline on your back marks your hitbox."
  },
  parry: {
    key: "J",
    name: "Parry",
    description: "One tap per cyan bullet. For closing rings, tap once per beat as each ring hits the marks. Rolls won’t help.",
    deadair: "Tap once per solid shot. The trail shows which TV fired it."
  },
  roll: {
    key: "2×",
    name: "Roll",
    description: "Double-tap a movement key to roll that way. Roll through red orbs or move around them. Leave striped lanes before they ignite.",
    touch: "Steer and tap Roll to pass through red orbs. Leave striped lanes before they ignite.",
    spaceKey: "Space",
    withSpace: "Press Space while moving or double-tap a direction to roll through red orbs. Leave striped lanes before they ignite."
  },
  redirect: {
    key: "K",
    name: "Redirect",
    description: "Stay in the gold beam’s path. Tap when the closing ring flashes white to reflect it."
  },
  vault: {
    key: "L",
    name: "Vault",
    description: "Tap when the violet arrows flash white to clear the descending wall of spikes."
  }
};
