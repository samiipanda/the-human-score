
const introScreen = document.getElementById("introScreen");
const gameScreen = document.getElementById("gameScreen");
const transitionScreen = document.getElementById("transitionScreen");
const resultScreen = document.getElementById("resultScreen");

const startBtn = document.getElementById("startBtn");
const soundToggle = document.getElementById("soundToggle");
const restartBtn = document.getElementById("restartBtn");
const continueBtn = document.getElementById("continueBtn");

let soundEnabled = true;
let audioContext;

// GLOBAL TEST NAVIGATION
let nextTestKey = "memory";

// REACTION VARIABLES
let round = 0;
let reactionTimes = [];
let startTime = 0;
let waitingTimeout;
let roundTimeout;
let isWaiting = false;
let isReady = false;
let gameActive = false;

const TOTAL_ROUNDS = 3;

// MEMORY VARIABLES
let memoryLevel = 0;
let memoryScore = 0;
let memorySequence = [];
let playerSequence = [];
let memoryLocked = false;
let memoryTimeout;

const memoryLevels = [3, 4, 5];

// FOCUS VARIABLES
let focusLevel = 0;
let focusScore = 0;
let focusLocked = false;
let focusTimer;
let focusNextTimer;

const focusLevels = [
  { size: 3, time: 8000 },
  { size: 4, time: 7000 },
  { size: 5, time: 6000 }
];

// DECISION VARIABLES
let decisionRound = 0;
let decisionScore = 0;
let decisionLocked = false;
let decisionTimer;
let decisionNextTimer;

const decisionQuestions = [
  {
    question: "WHICH ONE IS A PLANET?",
    options: ["MOON", "MARS"],
    correct: 1
  },
  {
    question: "WHICH ONE IS A MAMMAL?",
    options: ["DOLPHIN", "SHARK"],
    correct: 0
  },
  {
    question: "WHICH ONE IS A PRIME NUMBER?",
    options: ["9", "7"],
    correct: 1
  },
  {
    question: "WHICH ONE IS FASTER?",
    options: ["LIGHT", "SOUND"],
    correct: 0
  },
  {
    question: "WHICH ONE IS A GAS?",
    options: ["IRON", "OXYGEN"],
    correct: 1
  }
];

// AUDIO ENGINE
function playSound(frequency = 500, duration = 0.12) {
  if (!soundEnabled) return;

  try {
    audioContext ??= new (
      window.AudioContext || window.webkitAudioContext
    )();

    if (audioContext.state === "suspended") {
      audioContext.resume();
    }

    const oscillator = audioContext.createOscillator();
    const gain = audioContext.createGain();

    oscillator.type = "sine";
    oscillator.frequency.value = frequency;

    gain.gain.setValueAtTime(0.07, audioContext.currentTime);
    gain.gain.exponentialRampToValueAtTime(
      0.001,
      audioContext.currentTime + duration
    );

    oscillator.connect(gain);
    gain.connect(audioContext.destination);

    oscillator.start();
    oscillator.stop(audioContext.currentTime + duration);

  } catch (error) {
    console.log("Audio unavailable:", error);
  }
}

// SCREEN SWITCH
function showScreen(screen) {
  [
    introScreen,
    gameScreen,
    transitionScreen,
    resultScreen
  ].forEach(item => {
    if (item) item.classList.remove("active");
  });

  if (screen) screen.classList.add("active");
}

// SOUND TOGGLE
soundToggle.addEventListener("click", () => {
  soundEnabled = !soundEnabled;

  soundToggle.textContent = soundEnabled
    ? "🔊 SOUND ON"
    : "🔇 SOUND OFF";

  if (soundEnabled) playSound(700, 0.15);
});

// START GAME
startBtn.addEventListener("click", startGame);

function startGame() {
  clearAllTimers();

  sessionStorage.removeItem("reactionScore");
  sessionStorage.removeItem("memoryScore");
  sessionStorage.removeItem("focusScore");
  sessionStorage.removeItem("decisionScore");

  audioContext ??= new (
    window.AudioContext || window.webkitAudioContext
  )();

  if (audioContext.state === "suspended") {
    audioContext.resume();
  }

  round = 0;
  reactionTimes = [];
  gameActive = true;

  nextTestKey = "memory";

  showScreen(gameScreen);

  document.getElementById("testNumber").textContent = "TEST 01 / 05";
  document.getElementById("testName").textContent = "REACTION TEST";
  document.getElementById("progressBar").style.width = "20%";

  nextRound();
}

// REACTION TEST
function nextRound() {
  if (!gameActive) return;

  if (round >= TOTAL_ROUNDS) {
    finishReactionTest();
    return;
  }

  round++;
  isWaiting = true;
  isReady = false;

  document.getElementById("gameContent").innerHTML = `
    <p style="color:#00e5ff;letter-spacing:3px;">
      ROUND ${round} / ${TOTAL_ROUNDS}
    </p>

    <h2>WAIT FOR GREEN</h2>

    <p>Don't click until the screen changes.</p>

    <button id="reactionBtn" class="reaction-btn waiting">
      WAIT...
    </button>

    <p id="reactionMessage">Stay focused.</p>
  `;

  const reactionBtn = document.getElementById("reactionBtn");

  reactionBtn.addEventListener("click", handleReaction);

  const delay = 1500 + Math.random() * 2500;

  waitingTimeout = setTimeout(() => {
    if (!gameActive) return;

    isWaiting = false;
    isReady = true;
    startTime = performance.now();

    reactionBtn.classList.remove("waiting");
    reactionBtn.classList.add("ready");
    reactionBtn.textContent = "CLICK NOW!";

    document.getElementById("reactionMessage").textContent =
      "GO! GO! GO!";

    playSound(900, 0.12);

  }, delay);
}

function handleReaction() {
  if (!gameActive) return;

  const reactionBtn = document.getElementById("reactionBtn");
  const message = document.getElementById("reactionMessage");

  if (isWaiting) {
    clearTimeout(waitingTimeout);

    isWaiting = false;
    isReady = false;

    reactionTimes.push(null);

    reactionBtn.textContent = "TOO EARLY!";
    reactionBtn.classList.remove("waiting");
    reactionBtn.classList.add("failed");

    message.textContent = "False start! Be patient next round.";

    playSound(180, 0.3);

    roundTimeout = setTimeout(() => {
      if (gameActive) nextRound();
    }, 1200);

    return;
  }

  if (isReady) {
    const reactionTime = Math.round(
      performance.now() - startTime
    );

    reactionTimes.push(reactionTime);
    isReady = false;

    reactionBtn.textContent = `${reactionTime} ms`;
    reactionBtn.classList.remove("ready");
    reactionBtn.classList.add("success");

    message.textContent = "Nice reaction!";

    playSound(750, 0.18);

    roundTimeout = setTimeout(() => {
      if (gameActive) nextRound();
    }, 1400);
  }
}

// FINISH REACTION TEST
function finishReactionTest() {
  gameActive = false;
  isReady = false;
  isWaiting = false;

  const validTimes = reactionTimes.filter(
    time => time !== null
  );

  const average = validTimes.length
    ? Math.round(
        validTimes.reduce((total, time) => total + time, 0) /
        validTimes.length
      )
    : null;

  let score = 0;

  if (average !== null) {
    score = Math.max(
      0,
      Math.min(
        100,
        Math.round(100 - Math.max(0, average - 150) * 0.2)
      )
    );
  }

  sessionStorage.setItem("reactionScore", score);

  document.getElementById("completedMessage").innerHTML = `
    <div class="score-reveal">
      <div class="score-number">${score}</div>
      <div class="score-out-of">/ 100</div>

      <div class="score-label">
        ${score >= 85 ? "EXCELLENT REACTION!" :
          score >= 65 ? "GREAT PERFORMANCE!" :
          score >= 40 ? "KEEP IMPROVING!" :
          "CHALLENGE YOURSELF!"}
      </div>

      <div class="score-progress">
        <div class="score-progress-fill"
             style="--score-width:${score}%"></div>
      </div>

      <p>Average reaction: ${
        average === null ? "--" : average + " ms"
      }</p>
    </div>
  `;

  document.getElementById("nextTestName").textContent =
    "MEMORY TEST";

  document.getElementById("nextTestDescription").textContent =
    "Remember the numbers. Rebuild the sequence.";

  document.getElementById("testNumber").textContent =
    "TEST 01 COMPLETE";

  nextTestKey = "memory";

  showScreen(transitionScreen);
  playSound(650, 0.25);
}

// CONTINUE NAVIGATION
continueBtn.addEventListener("click", () => {
  playSound(700, 0.15);

  if (nextTestKey === "memory") {
    showScreen(gameScreen);

    document.getElementById("testNumber").textContent =
      "TEST 02 / 05";

    document.getElementById("testName").textContent =
      "MEMORY TEST";

    document.getElementById("progressBar").style.width =
      "40%";

    startMemoryTest();
  }

  else if (nextTestKey === "focus") {
    showScreen(gameScreen);

    document.getElementById("testNumber").textContent =
      "TEST 03 / 05";

    document.getElementById("testName").textContent =
      "FOCUS TEST";

    document.getElementById("progressBar").style.width =
      "60%";

    startFocusTest();
  }

  else if (nextTestKey === "decision") {
    showScreen(gameScreen);

    document.getElementById("testNumber").textContent =
      "TEST 04 / 05";

    document.getElementById("testName").textContent =
      "DECISION TEST";

    document.getElementById("progressBar").style.width =
      "80%";

    startDecisionTest();
  }

  else if (nextTestKey === "final") {
    showFinalReveal();
  }
});

// MEMORY TEST
function generateMemorySequence(length) {
  const numbers = [];

  while (numbers.length < length) {
    const number = Math.floor(Math.random() * 9) + 1;

    if (!numbers.includes(number)) {
      numbers.push(number);
    }
  }

  return numbers;
}

function startMemoryTest() {
  clearTimeout(memoryTimeout);

  memoryLevel = 0;
  memoryScore = 0;

  loadMemoryLevel();
}

function loadMemoryLevel() {
  if (memoryLevel >= memoryLevels.length) {
    finishMemoryTest();
    return;
  }

  memorySequence = generateMemorySequence(
    memoryLevels[memoryLevel]
  );

  playerSequence = [];
  memoryLocked = true;

  document.getElementById("gameContent").innerHTML = `
    <p style="color:#00e5ff;letter-spacing:3px;">
      LEVEL ${memoryLevel + 1} / 3
    </p>

    <h2>MEMORIZE THE NUMBERS</h2>

    <p>Remember the sequence before it disappears.</p>

    <div id="memoryDisplay" class="memory-display">
      ${memorySequence.join(" ")}
    </div>

    <p id="memoryMessage" class="memory-message">
      STUDY THE SEQUENCE...
    </p>
  `;

  const displayTime = 2000 + memorySequence.length * 500;

  memoryTimeout = setTimeout(() => {
    showMemoryInput();
  }, displayTime);
}

function showMemoryInput() {
  memoryLocked = false;

  document.getElementById("gameContent").innerHTML = `
    <p style="color:#00e5ff;letter-spacing:3px;">
      LEVEL ${memoryLevel + 1} / 3
    </p>

    <h2>REBUILD THE SEQUENCE</h2>

    <p>Select the numbers in the correct order.</p>

    <div id="memoryAnswer" class="memory-answer">
      ${memorySequence.map(() => `<span>_</span>`).join("")}
    </div>

    <div class="memory-grid">
      ${[1,2,3,4,5,6,7,8,9].map(number => `
        <button class="memory-number" data-number="${number}">
          ${number}
        </button>
      `).join("")}
    </div>

    <button id="memorySubmit" class="main-btn" disabled>
      CHECK ANSWER →
    </button>

    <p id="memoryMessage" class="memory-message"></p>
  `;

  document.querySelectorAll(".memory-number").forEach(button => {
    button.addEventListener("click", () => {
      selectMemoryNumber(Number(button.dataset.number));
    });
  });

  document.getElementById("memorySubmit")
    .addEventListener("click", checkMemoryAnswer);
}

function selectMemoryNumber(number) {
  if (memoryLocked) return;

  if (playerSequence.length >= memorySequence.length) return;

  playerSequence.push(number);

  const answer = document.getElementById("memoryAnswer");

  answer.innerHTML = playerSequence
    .map(value => `<span>${value}</span>`)
    .join("") +
    memorySequence.slice(playerSequence.length)
      .map(() => `<span>_</span>`)
      .join("");

  playSound(500 + number * 40, 0.1);

  document.getElementById("memorySubmit").disabled =
    playerSequence.length !== memorySequence.length;
}

function checkMemoryAnswer() {
  if (memoryLocked) return;

  const correct = memorySequence.every(
    (number, index) => number === playerSequence[index]
  );

  if (correct) {
    memoryScore += 100 / 3;

    document.getElementById("memoryMessage").textContent =
      "PERFECT! SEQUENCE MATCHED.";

    playSound(850, 0.2);

  } else {
    document.getElementById("memoryMessage").textContent =
      "NOT QUITE! TRY THE NEXT LEVEL.";

    playSound(180, 0.25);
  }

  memoryLocked = true;

  memoryTimeout = setTimeout(() => {
    memoryLevel++;
    loadMemoryLevel();
  }, 1300);
}

function finishMemoryTest() {
  const score = Math.round(memoryScore);

  sessionStorage.setItem("memoryScore", score);

  document.getElementById("completedMessage").innerHTML = `
    <div class="score-reveal">
      <div class="score-number">${score}</div>
      <div class="score-out-of">/ 100</div>

      <div class="score-label">
        ${score === 100 ? "MEMORY MASTER!" :
          score >= 66 ? "GREAT MEMORY!" :
          score >= 33 ? "NICE EFFORT!" :
          "KEEP PRACTICING!"}
      </div>
    </div>
  `;

  document.getElementById("nextTestName").textContent =
    "FOCUS TEST";

  document.getElementById("nextTestDescription").textContent =
    "Get ready to test your focus and attention.";

  document.getElementById("testNumber").textContent =
    "TEST 02 COMPLETE";

  nextTestKey = "focus";

  showScreen(transitionScreen);
  playSound(650, 0.25);
}

// FOCUS TEST
function startFocusTest() {
  clearInterval(focusTimer);
  clearTimeout(focusNextTimer);

  focusLevel = 0;
  focusScore = 0;

  loadFocusLevel();
}

function loadFocusLevel() {
  if (focusLevel >= focusLevels.length) {
    finishFocusTest();
    return;
  }

  focusLocked = false;

  const level = focusLevels[focusLevel];
  const total = level.size * level.size;

  const differentNumber = Math.floor(Math.random() * 9) + 1;

  let normalNumber = Math.floor(Math.random() * 9) + 1;

  while (normalNumber === differentNumber) {
    normalNumber = Math.floor(Math.random() * 9) + 1;
  }

  const oddPosition = Math.floor(Math.random() * total);

  let buttons = "";

  for (let i = 0; i < total; i++) {
    const number = i === oddPosition
      ? differentNumber
      : normalNumber;

    buttons += `
      <button class="focus-number"
        data-number="${number}">
        ${number}
      </button>
    `;
  }

  document.getElementById("gameContent").innerHTML = `
    <p class="focus-eyebrow">
      LEVEL ${focusLevel + 1} / 3
    </p>

    <h2>FIND THE ODD ONE!</h2>

    <p>One number is different. Find it fast!</p>

    <div class="focus-timer">
      <span id="focusTime">${level.time / 1000}</span>s
    </div>

    <div class="focus-grid" style="--grid-size:${level.size}">
      ${buttons}
    </div>

    <p id="focusMessage" class="focus-message">
      LOOK CAREFULLY...
    </p>
  `;

  document.querySelectorAll(".focus-number").forEach(button => {
    button.addEventListener("click", () => {
      if (focusLocked) return;

      const selected = Number(button.dataset.number);

      if (selected === differentNumber) {
        focusScore += Math.round(100 / 3);

        button.classList.add("focus-correct");

        document.getElementById("focusMessage").textContent =
          "CORRECT! GREAT FOCUS!";

        playSound(850, 0.2);

      } else {
        button.classList.add("focus-wrong");

        document.getElementById("focusMessage").textContent =
          "NOT THAT ONE! NEXT LEVEL...";

        playSound(180, 0.2);
      }

      endFocusLevel();
    });
  });

  let secondsLeft = level.time / 1000;

  focusTimer = setInterval(() => {
    secondsLeft--;

    const timerDisplay = document.getElementById("focusTime");

    if (timerDisplay) {
      timerDisplay.textContent = secondsLeft;
    }

    if (secondsLeft <= 0) {
      clearInterval(focusTimer);

      if (!focusLocked) {
        document.getElementById("focusMessage").textContent =
          "TIME'S UP!";

        endFocusLevel();
      }
    }
  }, 1000);
}

function endFocusLevel() {
  if (focusLocked) return;

  focusLocked = true;

  clearInterval(focusTimer);

  document.querySelectorAll(".focus-number").forEach(button => {
    button.disabled = true;
  });

  focusNextTimer = setTimeout(() => {
    focusLevel++;
    loadFocusLevel();
  }, 1200);
}

function finishFocusTest() {
  clearInterval(focusTimer);
  clearTimeout(focusNextTimer);

  const score = Math.min(100, focusScore);

  sessionStorage.setItem("focusScore", score);

  document.getElementById("completedMessage").innerHTML = `
    <div class="score-reveal">
      <div class="score-number">${score}</div>
      <div class="score-out-of">/ 100</div>

      <div class="score-label">
        ${score >= 99 ? "FOCUS MASTER!" :
          score >= 66 ? "SHARP EYES!" :
          score >= 33 ? "NICE EFFORT!" :
          "KEEP PRACTICING!"}
      </div>
    </div>
  `;

  document.getElementById("nextTestName").textContent =
    "DECISION TEST";

  document.getElementById("nextTestDescription").textContent =
    "Think fast. Make the right choice.";

  document.getElementById("testNumber").textContent =
    "TEST 03 COMPLETE";

  nextTestKey = "decision";

  showScreen(transitionScreen);
  playSound(650, 0.25);
}

// DECISION TEST
function startDecisionTest() {
  clearInterval(decisionTimer);
  clearTimeout(decisionNextTimer);

  decisionRound = 0;
  decisionScore = 0;

  loadDecisionRound();
}

function loadDecisionRound() {
  if (decisionRound >= decisionQuestions.length) {
    finishDecisionTest();
    return;
  }

  decisionLocked = false;

  const question = decisionQuestions[decisionRound];

  document.getElementById("gameContent").innerHTML = `
    <p class="decision-eyebrow">
      ROUND ${decisionRound + 1} / 5
    </p>

    <h2 class="decision-question">
      ${question.question}
    </h2>

    <div class="decision-timer">
      <span id="decisionTime">5</span>
      <small>SECONDS LEFT</small>
    </div>

    <div class="decision-options">
      ${question.options.map((option, index) => `
        <button class="decision-option"
          data-choice="${index}">
          <span>0${index + 1}</span>
          ${option}
        </button>
      `).join("")}
    </div>

    <p id="decisionMessage" class="decision-message">
      THINK FAST. CHOOSE WISELY.
    </p>
  `;

  document.querySelectorAll(".decision-option").forEach(button => {
    button.addEventListener("click", () => {
      chooseDecision(Number(button.dataset.choice));
    });
  });

  let seconds = 5;

  decisionTimer = setInterval(() => {
    seconds--;

    const timer = document.getElementById("decisionTime");

    if (timer) timer.textContent = seconds;

    if (seconds <= 0) {
      endDecisionRound(false);
    }
  }, 1000);
}

function chooseDecision(choice) {
  if (decisionLocked) return;

  const question = decisionQuestions[decisionRound];
  const correct = choice === question.correct;

  if (correct) {
    decisionScore += 20;
  }

  endDecisionRound(correct);
}

function endDecisionRound(correct) {
  if (decisionLocked) return;

  decisionLocked = true;

  clearInterval(decisionTimer);

  const message = document.getElementById("decisionMessage");

  message.textContent = correct
    ? "CORRECT! GREAT DECISION!"
    : "TIME'S UP OR WRONG ANSWER!";

  message.style.color = correct ? "#00e676" : "#ff526b";

  document.querySelectorAll(".decision-option").forEach(button => {
    button.disabled = true;
  });

  playSound(correct ? 850 : 180, 0.2);

  decisionNextTimer = setTimeout(() => {
    decisionRound++;
    loadDecisionRound();
  }, 1100);
}

function finishDecisionTest() {
  clearInterval(decisionTimer);
  clearTimeout(decisionNextTimer);

  const score = decisionScore;

  sessionStorage.setItem("decisionScore", score);

  document.getElementById("completedMessage").innerHTML = `
    <div class="score-reveal">
      <div class="score-number">${score}</div>
      <div class="score-out-of">/ 100</div>

      <div class="score-label">
        ${score === 100 ? "DECISION MASTER!" :
          score >= 60 ? "SMART CHOICES!" :
          score >= 40 ? "GOOD EFFORT!" :
          "KEEP PRACTICING!"}
      </div>
    </div>
  `;

  document.getElementById("nextTestName").textContent =
    "FINAL REVEAL";

  document.getElementById("nextTestDescription").textContent =
    "All challenges completed. Discover your final result.";

  document.getElementById("testNumber").textContent =
    "TEST 04 COMPLETE";

  nextTestKey = "final";

  showScreen(transitionScreen);
  playSound(650, 0.25);
}

// FINAL REVEAL

function showFinalReveal() {

  const reaction = Number(sessionStorage.getItem("reactionScore")) || 0;
  const memory = Number(sessionStorage.getItem("memoryScore")) || 0;
  const focus = Number(sessionStorage.getItem("focusScore")) || 0;
  const decision = Number(sessionStorage.getItem("decisionScore")) || 0;

  const totalScore = Math.round(
    (reaction + memory + focus + decision) / 4
  );

  document.getElementById("finalScore").textContent = totalScore;

  document.getElementById("resultTitle").textContent =
    "YOUR HUMAN SCORE";

  document.getElementById("resultDescription").textContent =
    "FOUR CHALLENGES. ONE RESULT.";

  showScreen(resultScreen);
}


// CLEAR ALL TIMERS
function clearAllTimers() {
  clearTimeout(waitingTimeout);
  clearTimeout(roundTimeout);
  clearTimeout(memoryTimeout);

  clearInterval(focusTimer);
  clearTimeout(focusNextTimer);

  clearInterval(decisionTimer);
  clearTimeout(decisionNextTimer);
}

// RESTART
restartBtn.addEventListener("click", () => {
  clearAllTimers();

  gameActive = false;
  isWaiting = false;
  isReady = false;

  memoryLocked = true;
  focusLocked = true;
  decisionLocked = true;

  nextTestKey = "memory";

  showScreen(introScreen);
});
