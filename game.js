(() => {
  'use strict';

  const apiUrl = 'https://rickandmortyapi.com/api/character';
  const highScoreKey = 'multiverse-who-high-score';
  const scoreEl = document.getElementById('score');
  const highScoreEl = document.getElementById('highScore');
  const livesEl = document.getElementById('lives');
  const imageEl = document.getElementById('characterImage');
  const questionEl = document.getElementById('questionText');
  const answersEl = document.getElementById('answers');
  const loadingEl = document.getElementById('loadingStatus');
  const statusEl = document.getElementById('gameStatus');
  const startBtn = document.getElementById('startBtn');
  const restartBtn = document.getElementById('restartBtn');
  const gameOverEl = document.getElementById('gameOver');
  const finalScoreEl = document.getElementById('finalScore');

  let score = 0;
  let lives = 3;
  let highScore = Number.parseInt(localStorage.getItem(highScoreKey), 10) || 0;
  let currentCharacter = null;
  let loading = false;

  function shuffle(items) {
    return [...items].sort(() => Math.random() - 0.5);
  }

  function updateHud() {
    scoreEl.textContent = String(score);
    highScoreEl.textContent = String(highScore);
    livesEl.textContent = `LIVES: ${lives}`;
  }

  async function loadQuestion() {
    if (loading) return;
    loading = true;
    startBtn.disabled = true;
    startBtn.hidden = false;
    startBtn.textContent = 'LOADING...';
    answersEl.replaceChildren();
    loadingEl.textContent = 'Searching the multiverse for a character...';

    try {
      const page = Math.floor(Math.random() * 42) + 1;
      const response = await fetch(`${apiUrl}?page=${page}`);
      if (!response.ok) throw new Error('Request failed');
      const choices = shuffle((await response.json()).results).slice(0, 4);
      currentCharacter = choices[Math.floor(Math.random() * choices.length)];
      imageEl.src = currentCharacter.image;
      imageEl.alt = currentCharacter.name;
      questionEl.textContent = 'WHO IS THIS CHARACTER?';
      shuffle(choices).forEach((character) => {
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'answer-button';
        button.textContent = character.name;
        button.addEventListener('click', () => answer(character.name));
        answersEl.append(button);
      });
      loadingEl.textContent = '';
      statusEl.textContent = 'Choose the correct character name.';
      startBtn.hidden = true;
    } catch {
      questionEl.textContent = 'UNABLE TO LOAD A QUESTION';
      loadingEl.textContent = 'Check your connection and try again.';
      startBtn.textContent = 'TRY AGAIN';
    } finally {
      loading = false;
      startBtn.disabled = false;
    }
  }

  function answer(name) {
    if (!currentCharacter || loading) return;
    const correct = name === currentCharacter.name;
    [...answersEl.children].forEach((button) => {
      button.disabled = true;
      if (button.textContent === currentCharacter.name) button.classList.add('correct');
      if (!correct && button.textContent === name) button.classList.add('incorrect');
    });

    if (correct) {
      score += 100;
      statusEl.textContent = 'Correct! +100 points.';
      if (score > highScore) {
        highScore = score;
        localStorage.setItem(highScoreKey, String(highScore));
      }
    } else {
      lives -= 1;
      statusEl.textContent = `Not quite. The answer was ${currentCharacter.name}.`;
    }
    updateHud();

    window.setTimeout(() => {
      if (lives === 0) {
        finalScoreEl.textContent = String(score);
        gameOverEl.hidden = false;
        restartBtn.focus();
      } else {
        loadQuestion();
      }
    }, 700);
  }

  function startGame() {
    score = 0;
    lives = 3;
    gameOverEl.hidden = true;
    updateHud();
    loadQuestion();
  }

  startBtn.addEventListener('click', startGame);
  restartBtn.addEventListener('click', startGame);
  updateHud();
  loadingEl.textContent = 'Press START QUIZ to begin.';
})();
