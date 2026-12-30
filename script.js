(() => {
  "use strict";

  const $ = (id) => document.getElementById(id);
  const screens = ["introScreen", "gameScreen", "transitionScreen", "resultScreen"];
  const state = {
    sound: true,
    scores: { reaction: 0, memory: 0, focus: 0, decision: 0 },
    reactionRound: 0,
    reactionTimes: [],
    reactionTimer: null,
    reactionStart: 0,
    reactionReady: false,
    memoryLevel: 0,
    memorySequence: [],
    memoryInput: [],
    focusLevel: 0,
    focusTimer: null,
    focusSeconds: 0,
    focusTarget: 0,
    decisionRound: 0,
    decisionTimer: null,
    decisionSeconds: 5,
    nextTest: "memory"
  };

  const tests = {
    reaction: { name: "REACTION TEST", title: "REACTION", description: "Wait for green, then react as quickly as you can.", category: "⚡ REACTION", levels: "3 ROUNDS" },
    memory: { name: "MEMORY TEST", title: "MEMORY", description: "Remember the numbers. Then enter them in the same order.", category: "🧠 MEMORY", levels: "3 LEVELS" },
    focus: { name: "FOCUS TEST", title: "FOCUS", description: "Find the one number that is different from the others.", category: "◎ FOCUS", levels: "3 LEVELS" },
    decision: { name: "DECISION TEST", title: "DECISION", description: "Read each quick question and choose the best answer.", category: "◇ DECISION", levels: "5 ROUNDS" }
  };

  function tone(frequency = 440, duration = 0.08) {
    if (!state.sound) return;
    try {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (!AudioContextClass) return;
      const ctx = new AudioContextClass();
      const oscillator = ctx.createOscillator();
      const gain = ctx.createGain();
      oscillator.frequency.value = frequency;
      oscillator.type = "sine";
      gain.gain.setValueAtTime(0.07, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
      oscillator.connect(gain);
      gain.connect(ctx.destination);
      oscillator.start();
      oscillator.stop(ctx.currentTime + duration);
      oscillator.onended = () => ctx.close();
    } catch (_) { /* Audio is optional; the game still works without it. */ }
  }

  function showScreen(id) {
    screens.forEach((screenId) => $(screenId).classList.toggle("active", screenId === id));
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function clearTimers() {
    clearTimeout(state.reactionTimer);
    clearInterval(state.focusTimer);
    clearInterval(state.decisionTimer);
    state.reactionTimer = state.focusTimer = state.decisionTimer = null;
  }

  function setTestHeader(index) {
    $("testNumber").textContent = `TEST 0${index} / 04`;
    $("testCounter").innerHTML = `0${index}<span>/04</span>`;
    $("progressBar").style.width = `${index * 25}%`;
  }

  function startGame() {
    clearTimers();
    state.scores = { reaction: 0, memory: 0, focus: 0, decision: 0 };
    state.reactionRound = 0;
    state.reactionTimes = [];
    state.memoryLevel = 0;
    state.focusLevel = 0;
    state.decisionRound = 0;
    startReaction();
  }

  function startTestScreen(index, name) {
    setTestHeader(index);
    $("testName").textContent = name;
    showScreen("gameScreen");
  }

  // TEST 1 — REACTION
  function startReaction() {
    startTestScreen(1, tests.reaction.name);
    state.reactionRound = 0;
    state.reactionTimes = [];
    renderReactionRound();
  }

  function renderReactionRound() {
    const round = state.reactionRound + 1;
    $("gameContent").innerHTML = `
      <p class="test-instruction">ROUND ${round} OF 3</p>
      <h3 class="test-prompt">Wait for the signal.</h3>
      <p class="test-instruction">Press the button only when it turns green.</p>
      <button id="reactionButton" class="reaction-btn" type="button">WAIT...</button>
      <p id="reactionStatus" class="test-status">Stay ready. Don't click early.</p>`;
    const button = $("reactionButton");
    state.reactionReady = false;
    button.addEventListener("click", handleReactionClick);
    const delay = 1400 + Math.random() * 2600;
    button.classList.add("waiting");
    state.reactionTimer = setTimeout(() => {
      if (!$("reactionButton")) return;
      state.reactionReady = true;
      state.reactionStart = performance.now();
      button.textContent = "CLICK NOW!";
      button.classList.remove("waiting");
      button.classList.add("ready");
      $("reactionStatus").textContent = "GO! GO! GO!";
      tone(760, 0.12);
    }, delay);
  }

  function handleReactionClick() {
    const button = $("reactionButton");
    if (!button) return;
    if (!state.reactionReady) {
      clearTimeout(state.reactionTimer);
      button.disabled = true;
      button.classList.remove("waiting");
      button.classList.add("failed");
      button.textContent = "TOO SOON";
      $("reactionStatus").textContent = "Wait for green next round. This round scores 0.";
      state.reactionTimes.push(null);
      tone(180, 0.16);
      setTimeout(nextReactionRound, 1000);
      return;
    }
    state.reactionReady = false;
    const elapsed = Math.round(performance.now() - state.reactionStart);
    state.reactionTimes.push(elapsed);
    button.disabled = true;
    button.classList.remove("ready");
    button.classList.add("success");
    button.textContent = `${elapsed} ms`;
    $("reactionStatus").textContent = "Nice reaction!";
    tone(620, 0.1);
    setTimeout(nextReactionRound, 1000);
  }

  function nextReactionRound() {
    state.reactionRound++;
    if (state.reactionRound < 3) renderReactionRound();
    else finishReaction();
  }

  function finishReaction() {
    const points = state.reactionTimes.map((ms) => {
      if (ms === null) return 0;
      if (ms < 220) return 100;
      if (ms < 300) return 85;
      if (ms < 400) return 70;
      if (ms < 500) return 55;
      if (ms < 650) return 40;
      return 25;
    });
    state.scores.reaction = Math.round(points.reduce((a, b) => a + b, 0) / 3);
    showTransition("reaction", "memory");
  }

  // TEST 2 — MEMORY
  function startMemory() {
    startTestScreen(2, tests.memory.name);
    state.memoryLevel = 0;
    renderMemoryLevel();
  }

  function renderMemoryLevel() {
    const length = [3, 4, 5][state.memoryLevel];
    state.memorySequence = Array.from({ length }, () => Math.floor(Math.random() * 9) + 1);
    state.memoryInput = [];
    $("gameContent").innerHTML = `
      <p class="test-instruction">LEVEL ${state.memoryLevel + 1} OF 3 · MEMORISE THE SEQUENCE</p>
      <h3 class="test-prompt">Remember these numbers</h3>
      <div id="memoryDisplay" class="memory-display">${state.memorySequence.join(" ")}</div>
      <p id="memoryStatus" class="test-status">The numbers will hide in a moment...</p>`;
    setTimeout(() => {
      const display = $("memoryDisplay");
      if (!display || !$("gameScreen").classList.contains("active")) return;
      display.textContent = "？ ？ ？";
      $("memoryStatus").textContent = "Now enter the numbers in the same order.";
      renderMemoryInput(length);
    }, 1800 + length * 350);
  }

  function renderMemoryInput(length) {
    const area = document.createElement("div");
    area.className = "memory-answer";
    area.id = "memoryAnswer";
    for (let i = 0; i < length; i++) {
      const slot = document.createElement("span");
      slot.textContent = "·";
      area.appendChild(slot);
    }
    const grid = document.createElement("div");
    grid.className = "memory-grid";
    for (let n = 1; n <= 9; n++) {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "memory-number";
      button.textContent = n;
      button.addEventListener("click", () => chooseMemoryNumber(n, length));
      grid.appendChild(button);
    }
    const submit = document.createElement("button");
    submit.type = "button";
    submit.className = "main-btn";
    submit.textContent = "CHECK SEQUENCE →";
    submit.disabled = true;
    submit.id = "memorySubmit";
    submit.addEventListener("click", checkMemory);
    $("gameContent").append(area, grid, submit);
  }

  function chooseMemoryNumber(number, length) {
    if (state.memoryInput.length >= length) return;
    state.memoryInput.push(number);
    const slots = $("memoryAnswer").children;
    slots[state.memoryInput.length - 1].textContent = number;
    slots[state.memoryInput.length - 1].classList.add("filled");
    $("memorySubmit").disabled = state.memoryInput.length !== length;
    tone(420 + number * 25, 0.05);
  }

  function checkMemory() {
    const correct = state.memorySequence.every((n, i) => n === state.memoryInput[i]);
    if (correct) {
      state.scores.memory += [25, 30, 45][state.memoryLevel];
      $("memoryStatus").textContent = "Correct sequence!";
      tone(700, 0.12);
    } else {
      $("memoryStatus").textContent = `Not quite. The sequence was ${state.memorySequence.join(" ")}.`;
      tone(190, 0.12);
    }
    $("memorySubmit").disabled = true;
    document.querySelectorAll(".memory-number").forEach((b) => b.disabled = true);
    setTimeout(() => {
      state.memoryLevel++;
      if (state.memoryLevel < 3) renderMemoryLevel();
      else {
        state.scores.memory = Math.min(100, state.scores.memory);
        showTransition("memory", "focus");
      }
    }, 1100);
  }

  // TEST 3 — FOCUS
  function startFocus() {
    startTestScreen(3, tests.focus.name);
    state.focusLevel = 0;
    renderFocusLevel();
  }

  function renderFocusLevel() {
    clearInterval(state.focusTimer);
    const size = [3, 4, 5][state.focusLevel];
    const total = size * size;
    const odd = Math.floor(Math.random() * total);
    const target = Math.floor(Math.random() * 8) + 1;
    let different = target === 9 ? 8 : target + 1;
    state.focusTarget = odd;
    state.focusSeconds = 9 - state.focusLevel;
    $("gameContent").innerHTML = `
      <p class="test-instruction">LEVEL ${state.focusLevel + 1} OF 3 · FIND THE ODD ONE</p>
      <h3 class="test-prompt">Which number is different?</h3>
      <div id="focusTimer" class="focus-timer">${state.focusSeconds}.0s</div>
      <div id="focusGrid" class="focus-grid" style="--grid-size:${size}"></div>
      <p id="focusStatus" class="test-status">Look carefully and tap the different number.</p>`;
    const grid = $("focusGrid");
    for (let i = 0; i < total; i++) {
      const value = i === odd ? different : target;
      const button = document.createElement("button");
      button.type = "button";
      button.className = "focus-number";
      button.textContent = value;
      button.addEventListener("click", () => chooseFocus(i, button));
      grid.appendChild(button);
    }
    state.focusTimer = setInterval(() => {
      state.focusSeconds -= 0.1;
      const timer = $("focusTimer");
      if (timer) timer.textContent = `${Math.max(0, state.focusSeconds).toFixed(1)}s`;
      if (state.focusSeconds <= 0) finishFocusRound(false, null);
    }, 100);
  }

  function chooseFocus(index, button) {
    if (state.focusTimer === null) return;
    const correct = index === state.focusTarget;
    finishFocusRound(correct, button);
  }

  function finishFocusRound(correct, chosenButton) {
    if (state.focusTimer === null) return;
    clearInterval(state.focusTimer);
    state.focusTimer = null;
    if (correct) {
      state.scores.focus += [25, 30, 45][state.focusLevel];
      if (chosenButton) chosenButton.classList.add("focus-correct");
      $("focusStatus").textContent = "Correct! Great focus.";
      tone(720, 0.1);
    } else {
      if (chosenButton) chosenButton.classList.add("focus-wrong");
      $("focusStatus").textContent = "Time's up or incorrect. Keep going!";
      tone(190, 0.1);
    }
    document.querySelectorAll(".focus-number").forEach((b) => b.disabled = true);
    setTimeout(() => {
      state.focusLevel++;
      if (state.focusLevel < 3) renderFocusLevel();
      else {
        state.scores.focus = Math.min(100, state.scores.focus);
        showTransition("focus", "decision");
      }
    }, 1000);
  }

  // TEST 4 — DECISION
  const decisionQuestions = [
    { q: "You have 10 minutes before leaving. What should you do first?", a: ["Start the most important task", "Scroll through random videos"], correct: 0 },
    { q: "Two routes are available. One is known to be closed. What is the sensible choice?", a: ["Take the open route", "Choose the closed route"], correct: 0 },
    { q: "You notice a mistake in your work. What should you do?", a: ["Ignore it", "Review and correct it"], correct: 1 },
    { q: "You don't understand an instruction. What's the best next step?", a: ["Guess without checking", "Ask for clarification"], correct: 1 },
    { q: "A message asks for your password. What should you do?", a: ["Keep it private", "Send it immediately"], correct: 0 }
  ];

  function startDecision() {
    startTestScreen(4, tests.decision.name);
    state.decisionRound = 0;
    state.scores.decision = 0;
    renderDecisionRound();
  }

  function renderDecisionRound() {
    clearInterval(state.decisionTimer);
    state.decisionSeconds = 8;
    const item = decisionQuestions[state.decisionRound];
    $("gameContent").innerHTML = `
      <p class="test-instruction">ROUND ${state.decisionRound + 1} OF 5</p>
      <h3 class="decision-question">${item.q}</h3>
      <div id="decisionTimer" class="decision-timer">${state.decisionSeconds}</div>
      <div id="decisionOptions" class="decision-options"></div>
      <p id="decisionStatus" class="test-status">Choose your answer before time runs out.</p>`;
    item.a.forEach((answer, index) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "decision-option";
      button.innerHTML = `<small>OPTION ${index + 1}</small>${answer}`;
      button.addEventListener("click", () => chooseDecision(index));
      $("decisionOptions").appendChild(button);
    });
    state.decisionTimer = setInterval(() => {
      state.decisionSeconds--;
      const timer = $("decisionTimer");
      if (timer) timer.textContent = state.decisionSeconds;
      if (state.decisionSeconds <= 0) finishDecisionRound(false);
    }, 1000);
  }

  function chooseDecision(index) {
    const item = decisionQuestions[state.decisionRound];
    finishDecisionRound(index === item.correct);
  }

  function finishDecisionRound(correct) {
    if (state.decisionTimer === null) return;
    clearInterval(state.decisionTimer);
    state.decisionTimer = null;
    if (correct) {
      state.scores.decision += 20;
      $("decisionStatus").textContent = "Good choice!";
      tone(680, 0.1);
    } else {
      $("decisionStatus").textContent = "Round complete. Move to the next one.";
      tone(190, 0.1);
    }
    document.querySelectorAll(".decision-option").forEach((b) => b.disabled = true);
    setTimeout(() => {
      state.decisionRound++;
      if (state.decisionRound < decisionQuestions.length) renderDecisionRound();
      else showFinalResult();
    }, 900);
  }

  function showTransition(completedKey, nextKey) {
    clearTimers();
    state.nextTest = nextKey;
    const completedIndex = Object.keys(tests).indexOf(completedKey) + 1;
    const next = tests[nextKey];
    $("completedMessage").textContent = `${tests[completedKey].title} completed · Score: ${state.scores[completedKey]}/100`;
    $("remainingText").textContent = `${4 - completedIndex} TO GO.`;
    $("nextLabel").textContent = `UP NEXT · TEST 0${completedIndex + 1} / 04`;
    $("nextTestName").textContent = next.name;
    $("nextTestDescription").textContent = next.description;
    $("nextCategory").textContent = next.category;
    $("nextLevels").textContent = next.levels;
    showScreen("transitionScreen");
    tone(540, 0.12);
  }

  function showFinalResult() {
    clearTimers();
    const values = Object.values(state.scores);
    const score = Math.round(values.reduce((sum, value) => sum + value, 0) / values.length);
    $("finalScore").textContent = "0";
    $("resultTitle").textContent = score >= 80 ? "OUTSTANDING RUN" : score >= 60 ? "SOLID PERFORMANCE" : score >= 40 ? "GOOD EFFORT" : "CHALLENGE COMPLETE";
    $("resultDescription").textContent = score >= 80
      ? "A strong run across the four challenges. You stayed sharp!"
      : score >= 60
        ? "A solid overall run. Each challenge gave you a different way to think."
        : score >= 40
          ? "You completed all four challenges. Try again and see how your score changes."
          : "You made it through all four challenges. Every run is a fresh attempt.";
    $("scoreBreakdown").innerHTML = Object.entries(state.scores).map(([key, value]) =>
      `<div class="breakdown-item"><strong>${value}</strong><span>${key.toUpperCase()}</span></div>`
    ).join("");
    $("scoreProgressFill").style.width = "0%";
    createFireParticles();
    showScreen("resultScreen");
    // Count the score up after the blue-fire reveal begins.
    const scoreNode = $("finalScore");
    const startTime = performance.now();
    const duration = 1500;
    function countScore(now) {
      const progress = Math.min(1, (now - startTime) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      scoreNode.textContent = Math.round(score * eased);
      if (progress < 1) requestAnimationFrame(countScore);
    }
    requestAnimationFrame(countScore);
    setTimeout(() => { $("scoreProgressFill").style.width = `${score}%`; }, 250);
    tone(800, 0.2);
    setTimeout(() => tone(1040, 0.28), 220);
  }

  function createFireParticles() {
    const container = $("fireParticles");
    if (!container) return;
    container.innerHTML = "";
    for (let i = 0; i < 34; i++) {
      const particle = document.createElement("span");
      particle.className = "fire-particle";
      particle.style.setProperty("--x", `${8 + Math.random() * 84}%`);
      particle.style.setProperty("--y", `${48 + Math.random() * 42}%`);
      particle.style.setProperty("--size", `${2 + Math.random() * 4}px`);
      particle.style.setProperty("--duration", `${1.5 + Math.random() * 2.2}s`);
      particle.style.setProperty("--delay", `${Math.random() * 1.8}s`);
      particle.style.setProperty("--drift", `${-45 + Math.random() * 90}px`);
      container.appendChild(particle);
    }
  }

  $("startBtn").addEventListener("click", startGame);
  $("continueBtn").addEventListener("click", () => {
    if (state.nextTest === "memory") startMemory();
    else if (state.nextTest === "focus") startFocus();
    else if (state.nextTest === "decision") startDecision();
  });
  $("restartBtn").addEventListener("click", startGame);
  $("soundToggle").addEventListener("click", () => {
    state.sound = !state.sound;
    $("soundToggle").textContent = `SOUND: ${state.sound ? "ON" : "OFF"}`;
    $("soundToggle").setAttribute("aria-pressed", String(state.sound));
    if (state.sound) tone(600, 0.08);
  });
})();
