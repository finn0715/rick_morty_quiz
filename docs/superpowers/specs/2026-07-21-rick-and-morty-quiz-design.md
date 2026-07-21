# Rick and Morty Character Quiz Design

## Goal

Build a static Korean-language browser quiz that uses the public Rick and Morty API to ask players to identify a character from its image.

## Experience

The player sees one character portrait and four possible names. A correct answer increases the score and advances immediately. An incorrect answer removes one of three lives. At zero lives, the game ends and presents the final score, high score, and a restart action.

The existing neon space-game surface is replaced with a dark, portal-inspired quiz UI. The visual system uses a charcoal laboratory backdrop, acid portal green, cyan electrical highlights, and magenta error feedback. A bubbling portal ring frames the central character portrait; the header reads `MULTIVERSE WHO?` beside score, best score, and three heart-shaped life indicators. Four large two-column answer buttons remain clear on touch screens, while a subtle bottom prefetch status makes the next-reality loading feel intentional.

## Data and Prefetching

- Request character records from `https://rickandmortyapi.com/api/character`.
- Build a question from one character image/name plus three distinct incorrect character names.
- Keep the active question separate from a FIFO question queue.
- While the player is answering, fill the queue until it contains up to four valid questions. This provides two or more ready questions after the current prompt.
- Do not repeat a character ID during a game until the pool makes repetition unavoidable.
- On an API failure, retain queued questions and show a retryable loading/error state only when no next question is ready.

## State

- `score`: starts at 0 and increases by 100 for each correct answer.
- `lives`: starts at 3 and decreases only for wrong answers.
- `highScore`: persisted with `localStorage` under a quiz-specific key.
- `currentQuestion`, `questionQueue`, `usedCharacterIds`, `isLoading`, and `isGameOver` govern the question flow.

## Interaction and Accessibility

- Answer choices are semantic buttons with keyboard focus styling.
- Once answered, all choices lock briefly and the selected answer shows correct/incorrect feedback before advancing.
- The primary start/restart button begins a fresh game and replenishes the prefetch queue.
- Loading, error, score, and remaining-life changes are announced through an `aria-live` status region.
- The UI must remain readable and usable at narrow mobile widths.

## Scope

No server, login, or API key is required. The implementation remains plain HTML, CSS, and browser JavaScript, using the public API directly.
