/** Five minutes away, measured from the existing browser visit stamps. Not a save field. */
export const WELCOME_AWAY_MS = 5 * 60 * 1000;

export function shouldWelcomeBack(previousEndedAt, startedAt, minimum = WELCOME_AWAY_MS) {
  return Number.isSafeInteger(previousEndedAt) && Number.isSafeInteger(startedAt)
    && startedAt >= previousEndedAt && startedAt - previousEndedAt >= minimum;
}
