# Rick and Morty Character Quiz Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the current canvas shooter with a Korean Rick and Morty character-name quiz backed by the public API.

**Architecture:** `index.html` provides the semantic game shell and accessible status elements. `game.js` owns question construction, bounded prefetching, game state, and DOM rendering. `style.css` provides the responsive portal-lab visual system and answer feedback states.

**Tech Stack:** Static HTML, CSS, browser JavaScript, Rick and Morty public REST API, `localStorage`.

## Global Constraints

- Keep the app dependency-free and serve it as static files.
- Fetch data only from `https://rickandmortyapi.com/api/character`.
- Keep up to four future questions ready while one question is displayed.
- End the game after three wrong answers; correct answers add 100 points.
- Store the high score locally and provide Korean UI copy.
- Preserve keyboard access, focus styles, a live status region, and narrow-screen usability.

---

### Task 1: Replace the shooter markup with an accessible quiz shell

**Files:**
- Modify: `index.html`

**Interfaces:**
- Produces IDs consumed by `game.js`: `startBtn`, `restartBtn`, `score`, `highScore`, `lives`, `characterImage`, `questionText`, `answers`, `gameStatus`, `loadingStatus`, and `gameOver`.

- [ ] **Step 1: Replace the canvas/HUD/overlay markup with semantic header, quiz card, answer list, and game-over dialog.**

```html
<main class="quiz-shell">
  <header class="quiz-header">
    <a class="brand" href="/" aria-label="MULTIVERSE WHO? 처음으로">MULTIVERSE <strong>WHO?</strong></a>
    <div class="scoreboard">
      <p>점수 <strong id="score">0</strong></p>
      <p>최고 <strong id="highScore">0</strong></p>
      <p aria-label="남은 기회"><span id="lives">♥ ♥ ♥</span></p>
    </div>
  </header>
  <section class="quiz-card" aria-labelledby="questionText">
    <div class="portal-frame"><img id="characterImage" alt="" /></div>
    <p class="prompt" id="questionText">이 캐릭터의 이름은?</p>
    <div class="answer-grid" id="answers" aria-label="이름 선택지"></div>
    <p id="loadingStatus" aria-live="polite"></p>
  </section>
  <button id="startBtn" class="primary-action">차원 이동 시작</button>
  <section id="gameOver" class="game-over" hidden aria-labelledby="gameOverTitle">
    <h1 id="gameOverTitle">차원 붕괴!</h1>
    <p>최종 점수 <strong id="finalScore">0</strong></p>
    <button id="restartBtn" class="primary-action">다시 도전하기</button>
  </section>
  <p id="gameStatus" class="sr-only" aria-live="assertive"></p>
</main>
```

- [ ] **Step 2: Manually inspect HTML structure and verify every JavaScript-facing ID is unique.**

Run: `rg 'id="(startBtn|restartBtn|score|highScore|lives|characterImage|questionText|answers|gameStatus|loadingStatus|gameOver)"' index.html`

Expected: each required ID appears once.

### Task 2: Build the portal-lab responsive visual system

**Files:**
- Modify: `style.css`

**Interfaces:**
- Consumes: quiz shell class names from Task 1.
- Produces: `.answer-button.correct`, `.answer-button.incorrect`, `.answer-button:focus-visible`, and mobile layout behavior.

- [ ] **Step 1: Replace the shooter styles with the portal visual tokens and layout.**

```css
:root { --void:#080b0c; --surface:#11191a; --portal:#b8ff3e; --electric:#4ae4e8; --danger:#ff4fa3; --ink:#f3ffe3; }
.portal-frame { background:radial-gradient(circle, rgba(184,255,62,.35), transparent 58%); border:2px solid var(--portal); box-shadow:0 0 42px rgba(184,255,62,.4); }
.answer-grid { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:12px; }
.answer-button.correct { border-color:var(--portal); background:rgba(184,255,62,.18); }
.answer-button.incorrect { border-color:var(--danger); background:rgba(255,79,163,.16); }
@media (max-width:620px) { .answer-grid { grid-template-columns:1fr; } }
```

- [ ] **Step 2: Verify CSS syntax.**

Run: `node --check game.js`

Expected: no output after Task 3 replaces the existing script; CSS is visually checked in the browser because no CSS linter is configured.

### Task 3: Implement question creation and bounded API prefetch queue

**Files:**
- Modify: `game.js`

**Interfaces:**
- Consumes: the IDs defined in Task 1.
- Produces: `startGame()`, `answerQuestion(selectedName)`, and a queue holding zero to four `{ character, choices }` questions.

- [ ] **Step 1: Add a pure question builder before DOM wiring.**

```js
function buildQuestion(characters, usedIds) {
  const available = characters.filter((character) => !usedIds.has(character.id));
  const character = available[Math.floor(Math.random() * available.length)];
  const wrongChoices = characters
    .filter((item) => item.id !== character.id && item.name !== character.name)
    .sort(() => Math.random() - 0.5)
    .slice(0, 3)
    .map((item) => item.name);
  usedIds.add(character.id);
  return { character, choices:[character.name, ...wrongChoices].sort(() => Math.random() - 0.5) };
}
```

- [ ] **Step 2: Implement `fetchCharacterBatch()` and `fillQuestionQueue()` so the queue never exceeds four.**

```js
async function fillQuestionQueue() {
  while (questionQueue.length < 4 && !isFetching) {
    isFetching = true;
    const batch = await fetchCharacterBatch();
    questionQueue.push(buildQuestion(batch, usedCharacterIds));
    isFetching = false;
  }
}
```

- [ ] **Step 3: Implement DOM rendering, 3-life scoring, answer lockout, and failure/retry status.**

```js
function answerQuestion(selectedName) {
  if (answerLocked || isGameOver) return;
  answerLocked = true;
  const isCorrect = selectedName === currentQuestion.character.name;
  score += isCorrect ? 100 : 0;
  lives -= isCorrect ? 0 : 1;
  renderFeedback(selectedName, isCorrect);
  window.setTimeout(() => lives === 0 ? finishGame() : showNextQuestion(), 650);
}
```

- [ ] **Step 4: Syntax-check the script.**

Run: `node --check game.js`

Expected: exit code 0 with no output.

### Task 4: Verify the full user flow in a browser

**Files:**
- No source changes expected unless verification identifies a defect.

**Interfaces:**
- Consumes: the completed static site.
- Produces: manual verification evidence.

- [ ] **Step 1: Serve the site.**

Run: `python -m http.server 4173`

Expected: server listens at `http://127.0.0.1:4173`.

- [ ] **Step 2: Verify desktop interaction.**

Check: start the game, choose a correct and an incorrect answer, confirm score/lives update, confirm a preloaded next question appears without a blocking wait, exhaust all three lives, and restart.

- [ ] **Step 3: Verify mobile and error handling.**

Check: use a narrow viewport, confirm choices stack into one column, reload with the API unavailable, confirm a readable retry state, restore the network, and confirm the retry starts the quiz.

- [ ] **Step 4: Verify persistence.**

Check: finish with a score, reload, and confirm the high-score display remains at least that score.
