// Beats the plays add to the script, registered by their own modules: an event name → [stage direction key, line key
// or null]. The prompt book merges them with its own (src/prompt-book.js); their {slots} come from state.beatParams.
export const extraBeats = {};

export function addBeats(map) {
  Object.assign(extraBeats, map);
}
