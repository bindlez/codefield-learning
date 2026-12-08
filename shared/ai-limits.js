// Keep the browser and server in agreement about how much evidence one
// ambient request may carry. The server remains the final clamp.
export const AMBIENT_LIMITS = Object.freeze({
  contextChars: 24000,
  questionChars: 4000,
  historyMessages: 8,
  historyChars: 12000,
  answerChars: 16000
});
