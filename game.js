(() => {
  'use strict';

  const API_URL = 'https://rickandmortyapi.com/api/character';
  const PREFETCH_TARGET = 4;
  const MAX_QUESTION_ATTEMPTS = 4;
  const HIGH_SCORE_KEY = 'multiverse-who-high-score';
  const FEEDBACK_DELAY = 650;

  const startBtn = document.getElementById('startBtn');
  const restartBtn = document.getElementById('restartBtn');
  const scoreEl = document.getElementById('score');
  const highScoreEl = document.getElementById('highScore');
  const livesEl = document.getElementById('lives');
  const characterImage = document.getElementById('characterImage');
  const questionText = document.getElementById('questionText');
  const answersEl = document.getElementById('answers');
  const gameStatus = document.getElementById('gameStatus');
  const loadingStatus = document.getElementById('loadingStatus');
  const gameOverEl = document.getElementById('gameOver');
  const finalScoreEl = document.getElementById('finalScore');

  let score = 0;
  let highScore = readHighScore();
  let lives = 3;
  let currentQuestion = null;
  let questionQueue = [];
  let usedCharacterIds = new Set();
  let answerLocked = false;
  let isGameRunning = false;
  let isGameOver = false;
  let isFetching = false;
  let prefetchPromise = null;
  let prefetchGeneration = -1;
  let pageCount = 1;
  let gameGeneration = 0;
  let requestController = null;
  let feedbackTimer = null;

  function readHighScore() {
    try {
      const savedScore = Number.parseInt(localStorage.getItem(HIGH_SCORE_KEY), 10);
      return Number.isFinite(savedScore) && savedScore > 0 ? savedScore : 0;
    } catch (error) {
      return 0;
    }
  }

  function saveHighScore() {
    if (score <= highScore) {
      return;
    }

    highScore = score;
    try {
      localStorage.setItem(HIGH_SCORE_KEY, String(highScore));
    } catch (error) {
      // The current-session high score still works when storage is unavailable.
    }
  }

  function shuffle(items) {
    const shuffled = [...items];
    for (let index = shuffled.length - 1; index > 0; index -= 1) {
      const swapIndex = Math.floor(Math.random() * (index + 1));
      [shuffled[index], shuffled[swapIndex]] = [shuffled[swapIndex], shuffled[index]];
    }
    return shuffled;
  }

  function buildQuestion(characters, usedIds) {
    const candidates = characters.filter((character) => {
      return !usedIds.has(character.id) && character.name;
    });

    const possibleCharacters = candidates.filter((character) => {
      const names = new Set([character.name]);
      characters.forEach((item) => {
        if (item.id !== character.id && item.name) {
          names.add(item.name);
        }
      });
      return names.size >= 4;
    });

    if (possibleCharacters.length === 0) {
      return null;
    }

    const character = possibleCharacters[Math.floor(Math.random() * possibleCharacters.length)];
    const wrongChoices = shuffle(characters)
      .filter((item) => item.id !== character.id && item.name !== character.name)
      .reduce((names, item) => {
        if (!names.includes(item.name) && names.length < 3) {
          names.push(item.name);
        }
        return names;
      }, []);

    if (wrongChoices.length !== 3) {
      return null;
    }

    usedIds.add(character.id);
    return {
      character,
      choices: shuffle([character.name, ...wrongChoices])
    };
  }

  async function fetchCharacterBatch(signal) {
    const page = Math.floor(Math.random() * pageCount) + 1;
    const response = await fetch(`${API_URL}?page=${page}`, { signal });

    if (!response.ok) {
      throw new Error(`API request failed with status ${response.status}.`);
    }

    const data = await response.json();
    pageCount = Number.isInteger(data.info?.pages) && data.info.pages > 0 ? data.info.pages : pageCount;

    if (!Array.isArray(data.results)) {
      throw new Error('The character API returned no usable characters.');
    }

    return data.results;
  }

  async function createQuestion(signal) {
    for (let attempt = 0; attempt < MAX_QUESTION_ATTEMPTS; attempt += 1) {
      const batch = await fetchCharacterBatch(signal);
      const question = buildQuestion(batch, usedCharacterIds);
      if (question) {
        return question;
      }
    }

    throw new Error('새로운 문제를 만들 캐릭터를 찾지 못했습니다.');
  }

  function fillQuestionQueue(generation = gameGeneration) {
    if (!isGameRunning || generation !== gameGeneration || isGameOver) {
      return Promise.resolve();
    }

    if (isFetching && prefetchGeneration === generation) {
      return prefetchPromise;
    }

    isFetching = true;
    prefetchGeneration = generation;
    prefetchPromise = (async () => {
      while (questionQueue.length < PREFETCH_TARGET && generation === gameGeneration && !isGameOver) {
        const question = await createQuestion(requestController.signal);
        if (generation !== gameGeneration || isGameOver) {
          return;
        }
        questionQueue.push(question);
      }
    })()
      .catch((error) => {
        if (generation === gameGeneration && error.name !== 'AbortError') {
          handlePrefetchError(error);
        }
      })
      .finally(() => {
        if (prefetchGeneration === generation) {
          isFetching = false;
          prefetchPromise = null;
        }
      });

    return prefetchPromise;
  }

  function updateHud() {
    scoreEl.textContent = String(score);
    highScoreEl.textContent = String(highScore);
    livesEl.textContent = '♥'.repeat(lives) + '♡'.repeat(3 - lives);
  }

  function setLoading(message) {
    loadingStatus.textContent = message;
  }

  function announce(message) {
    gameStatus.textContent = message;
  }

  function renderQuestion(question) {
    currentQuestion = question;
    answerLocked = false;
    startBtn.hidden = true;
    startBtn.disabled = false;
    characterImage.src = question.character.image;
    characterImage.alt = '이름을 맞혀야 하는 캐릭터';
    questionText.textContent = '이 캐릭터의 이름은 무엇일까요?';
    answersEl.replaceChildren();

    question.choices.forEach((name) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'answer-button';
      button.textContent = name;
      button.addEventListener('click', () => answerQuestion(name));
      answersEl.append(button);
    });

    setLoading('');
    announce('새 문제가 준비되었습니다. 캐릭터의 이름을 선택하세요.');
  }

  function renderLoadingQuestion() {
    currentQuestion = null;
    answerLocked = true;
    characterImage.removeAttribute('src');
    characterImage.alt = '';
    questionText.textContent = '다음 차원을 불러오는 중입니다…';
    answersEl.replaceChildren();
  }

  function showRetryState() {
    renderLoadingQuestion();
    questionText.textContent = '문제를 불러오지 못했습니다.';
    setLoading('네트워크 연결을 확인한 뒤 다시 시도해 주세요.');
    startBtn.hidden = false;
    startBtn.disabled = false;
    startBtn.textContent = '다시 시도';
    announce('문제를 불러오지 못했습니다. 다시 시도 버튼을 눌러 주세요.');
  }

  function handlePrefetchError() {
    if (currentQuestion || questionQueue.length > 0) {
      setLoading('다음 문제를 미리 불러오지 못했습니다. 현재 문제는 계속 풀 수 있습니다.');
      return;
    }
    showRetryState();
  }

  function resetGame() {
    gameGeneration += 1;
    requestController?.abort();
    requestController = new AbortController();
    window.clearTimeout(feedbackTimer);

    score = 0;
    lives = 3;
    currentQuestion = null;
    questionQueue = [];
    usedCharacterIds = new Set();
    answerLocked = true;
    isGameRunning = true;
    isGameOver = false;
    isFetching = false;
    prefetchPromise = null;
    prefetchGeneration = -1;
    gameOverEl.hidden = true;
    startBtn.hidden = true;
    startBtn.disabled = false;
    updateHud();
    renderLoadingQuestion();
  }

  async function startGame() {
    if (isGameRunning && currentQuestion) {
      return;
    }

    const continuingAfterError = isGameRunning;
    const generation = gameGeneration;

    if (!continuingAfterError) {
      resetGame();
    }

    const activeGeneration = continuingAfterError ? generation : gameGeneration;
    startBtn.disabled = true;
    startBtn.hidden = false;
    startBtn.textContent = '문제 불러오는 중…';
    renderLoadingQuestion();
    setLoading('차원 포털에서 캐릭터를 찾는 중입니다…');

    try {
      const nextQuestion = questionQueue.shift() || await createQuestion(requestController.signal);
      if (activeGeneration !== gameGeneration || isGameOver) {
        return;
      }

      renderQuestion(nextQuestion);
      startBtn.hidden = true;
      fillQuestionQueue(activeGeneration);
    } catch (error) {
      if (activeGeneration === gameGeneration && error.name !== 'AbortError') {
        showRetryState();
      }
    }
  }

  function answerQuestion(selectedName) {
    if (answerLocked || isGameOver || !currentQuestion) {
      return;
    }

    answerLocked = true;
    const isCorrect = selectedName === currentQuestion.character.name;
    const buttons = answersEl.querySelectorAll('.answer-button');

    buttons.forEach((button) => {
      button.disabled = true;
      if (button.textContent === currentQuestion.character.name) {
        button.classList.add('correct');
      }
      if (!isCorrect && button.textContent === selectedName) {
        button.classList.add('incorrect');
      }
    });

    if (isCorrect) {
      score += 100;
      saveHighScore();
      announce('정답입니다! 100점을 얻었습니다.');
    } else {
      lives -= 1;
      announce(`아쉽습니다. 정답은 ${currentQuestion.character.name}입니다. 기회가 ${lives}번 남았습니다.`);
    }
    updateHud();

    feedbackTimer = window.setTimeout(() => {
      if (lives === 0) {
        finishGame();
      } else {
        showNextQuestion();
      }
    }, FEEDBACK_DELAY);
  }

  async function showNextQuestion() {
    const generation = gameGeneration;
    const nextQuestion = questionQueue.shift();

    if (nextQuestion) {
      renderQuestion(nextQuestion);
      fillQuestionQueue(generation);
      return;
    }

    renderLoadingQuestion();
    setLoading('다음 문제를 불러오는 중입니다…');
    try {
      const question = await createQuestion(requestController.signal);
      if (generation !== gameGeneration || isGameOver) {
        return;
      }
      renderQuestion(question);
      fillQuestionQueue(generation);
    } catch (error) {
      if (generation === gameGeneration && error.name !== 'AbortError') {
        showRetryState();
      }
    }
  }

  function finishGame() {
    isGameOver = true;
    isGameRunning = false;
    answerLocked = true;
    saveHighScore();
    updateHud();
    finalScoreEl.textContent = String(score);
    gameOverEl.hidden = false;
    announce(`게임 종료. 최종 점수는 ${score}점입니다.`);
    restartBtn.focus();
  }

  startBtn.addEventListener('click', startGame);
  restartBtn.addEventListener('click', startGame);

  updateHud();
  renderLoadingQuestion();
  setLoading('시작 버튼을 눌러 퀴즈를 시작하세요.');

  window.startGame = startGame;
  window.answerQuestion = answerQuestion;
})();
