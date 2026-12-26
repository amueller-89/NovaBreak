const RESULTS = {
  victory: "Victory",
  unlocked: "{boss} unlocked",
  attempt: "{boss}  /  Attempt {attempt}",
  total: "Total score",
  bonus: "+{points}",
  deduction: "−{points}",
  clearBonus: "Victory",
  noHits: "No hits taken",
  oneHit: "{hits} hit taken",
  manyHits: "{hits} hits taken",
  timeBonus: "Time · {time}",
  precision: "{perfect} perfect parries",
  summary: "{parries} parries  ·  {counters} specials  ·  {rolls} rolls",

  startingLetters: "AAA",  // Three uppercase letters A–Z.
  initials: "Enter initials",
  touch: "Tap the arrows",
  keyboard: "Type A–Z or use arrows",
  next: "Next letter {number}",
  previous: "Previous letter {number}",
  save: "Save score",
  saved: "Score recorded for {name}",
  cutoff: "Top 10 cutoff · {points}",

  // High scores
  localTab: "Local",
  globalTab: "Global",
  share: "Share globally",
  submit: "Submit globally",
  world: "Global top 10",
  loading: "Loading scores…",
  unavailable: "Global scores unavailable",
  remove: "Delete my global scores",
  confirmDelete: "Confirm deletion",
  removing: "Deleting…",
  tryDelete: "Try deleting again",
  thresholds: "Rank thresholds",
  grades: { S: "S", A: "A", B: "B", C: "C", D: "D" },
  cleanMinimum: "{thousands}K+ · No hits",
  minimum: "{thousands}K+",
  lowest: "<40K",
  columns: ["No.", "Name", "Rank", "Time", "Score"],
  blankName: "---",
  blankScore: "—",
  temporary: "Browser storage unavailable. Scores last until reload.",
  local: "Saved in this browser",
  first: "No scores yet",
  attemptPhase: "P{phase}",
  newBest: "New best",
  saveAttempt: "Save score · {points}",

  // Player defeat
  lost: "Defeated",
  lostAttempt: "Attempt {attempt}  /  Phase {phase}",
  stats: ["Time", "Parries", "Perfect", "Specials"],
  hints: {
    dodge: "Red orbs cannot be parried. Move into a gap or roll through them. Keep parrying the cyan shots.",
    shot: "One tap returns one bullet. Move into a gap before you parry a dense volley.",
    beat: "Tap once per cyan ring as it reaches the marks. The rings follow you through rolls.",
    redirect: "Redirect the gold beam when the ring flashes white, or roll out of its path.",
    vault: "Vault when the violet arrows flash white, or roll through the falling spikes.",
    lanes: "Roll sideways out of the striped lanes. Stay in the gap until the red light fades.",
    duet: [
      "Listen for eight counts, then echo the melody. Parry cyan rings and redirect gold notes.",
      "Echo the Call twice. Parry cyan rings and redirect gold notes."
    ],
    rail: "Move or roll into the safe track before the train arrives. Stay there until the clear track changes.",
    spark: [
      "Keep parrying the rings even as you roll between tracks.",
      "Parry cyan rings and redirect gold ones. Both work during a roll."
    ],
    deadair: { shot: "Shots pass through you during the Snap and wind-up. Find a gap, then parry cyan and dodge red when LIVE returns." }
  }
};
