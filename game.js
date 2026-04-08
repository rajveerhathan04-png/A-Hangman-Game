// ------------------------------
// HANGMAN GAME CLASS 
// ------------------------------
class HangmanGame {
    constructor(wordData, maxWrong = 6) {
        this.originalWord = wordData.word.toUpperCase();
        this.hint = wordData.hint;
        this.maxWrong = maxWrong;
        this.guessedLetters = new Set();
        this.correctIndices = new Array(this.originalWord.length).fill(false);
        this.wrongCount = 0;
        this.gameActive = true;
        this.winFlag = false;
    }

    static isValidLetter(letter) {
        return /^[A-Za-z]$/.test(letter);
    }

    processGuess(letter) {
        if (!this.gameActive) {
            return { outcome: 'inactive', message: 'Game over! Press "Play Again" to start new game.', updated: false, gameEnded: true };
        }
        
        const upperLetter = letter.toUpperCase();
        
        if (!HangmanGame.isValidLetter(upperLetter)) {
            return { outcome: 'invalid', message: 'Please enter a valid letter (A-Z).', updated: false, gameEnded: false };
        }
        
        if (this.guessedLetters.has(upperLetter)) {
            return { outcome: 'repeat', message: `You already guessed "${upperLetter}". Try another!`, updated: false, gameEnded: false };
        }
        
        this.guessedLetters.add(upperLetter);
        const isCorrect = this.originalWord.includes(upperLetter);
        let updated = false;
        
        if (isCorrect) {
            for (let i = 0; i < this.originalWord.length; i++) {
                if (this.originalWord[i] === upperLetter && !this.correctIndices[i]) {
                    this.correctIndices[i] = true;
                    updated = true;
                }
            }
        } else {
            this.wrongCount++;
            updated = true;
        }

        const allRevealed = this.correctIndices.every(v => v === true);
        let gameEnded = false;
        let outcome = isCorrect ? 'correct' : 'wrong';
        let message = isCorrect ? `Good! "${upperLetter}" is in the word.` : `Oops! "${upperLetter}" is not in the word.`;

        if (allRevealed) {
            this.gameActive = false;
            this.winFlag = true;
            gameEnded = true;
            message = `🎉 CONGRATULATIONS! You guessed the word "${this.originalWord}"! You win! 🎉`;
            outcome = 'win';
        } else if (this.wrongCount >= this.maxWrong) {
            this.gameActive = false;
            this.winFlag = false;
            gameEnded = true;
            message = `💀 GAME OVER! The word was "${this.originalWord}". Better luck next time! 💀`;
            outcome = 'lose';
        }

        return { outcome, message, updated, gameEnded, wrongCount: this.wrongCount, allRevealed, word: this.originalWord };
    }

    getWordDisplayArray() {
        return this.originalWord.split('').map((ch, idx) => this.correctIndices[idx] ? ch : '_');
    }

    getWrongCount() {
        return this.wrongCount;
    }

    isGameActive() {
        return this.gameActive;
    }

    getGuessedLetters() {
        return Array.from(this.guessedLetters).sort();
    }

    getHint() {
        return this.hint;
    }
}

// ------------------------------
// GLOBAL STATE & DOM MANAGEMENT
// ------------------------------
let currentGame = null;
let wordsLibrary = [];
let hangmanImages = [];

// Build SVG hangman images (6+ images requirement)
function buildHangmanImageSrc(wrongCount) {
    const stage = Math.min(wrongCount, 6);
    const gallows = `<line x1="40" y1="180" x2="160" y2="180" stroke="#4a3729" stroke-width="5" stroke-linecap="round"/>
                     <line x1="80" y1="180" x2="80" y2="30" stroke="#4a3729" stroke-width="5"/>
                     <line x1="80" y1="30" x2="140" y2="30" stroke="#4a3729" stroke-width="5"/>
                     <line x1="140" y1="30" x2="140" y2="55" stroke="#4a3729" stroke-width="4"/>`;
    
    let bodyParts = '';
    if (stage >= 1) bodyParts += `<circle cx="140" cy="70" r="12" fill="none" stroke="#2c2c2c" stroke-width="3"/>`;
    if (stage >= 2) bodyParts += `<line x1="140" y1="82" x2="140" y2="125" stroke="#2c2c2c" stroke-width="3"/>`;
    if (stage >= 3) bodyParts += `<line x1="140" y1="95" x2="115" y2="110" stroke="#2c2c2c" stroke-width="3"/>`;
    if (stage >= 4) bodyParts += `<line x1="140" y1="95" x2="165" y2="110" stroke="#2c2c2c" stroke-width="3"/>`;
    if (stage >= 5) bodyParts += `<line x1="140" y1="125" x2="120" y2="150" stroke="#2c2c2c" stroke-width="3"/>`;
    if (stage >= 6) bodyParts += `<line x1="140" y1="125" x2="160" y2="150" stroke="#2c2c2c" stroke-width="3"/>`;
    
    const svgContent = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200" width="200" height="200">
        <rect width="200" height="200" fill="#f4e3c6" rx="15"/>
        ${gallows}
        ${bodyParts}
    </svg>`;
    return 'data:image/svg+xml,' + encodeURIComponent(svgContent);
}

function initHangmanImages() {
    const images = [];
    for (let i = 0; i <= 6; i++) {
        images.push(buildHangmanImageSrc(i));
    }
    return images;
}

// UI Update Functions
function refreshGameUI() {
    if (!currentGame) return;
    
    const wordArray = currentGame.getWordDisplayArray();
    const wordContainer = document.getElementById('wordContainer');
    wordContainer.innerHTML = '';
    
    for (let letter of wordArray) {
        const slot = document.createElement('div');
        slot.className = 'letter-slot';
        if (letter !== '_') slot.classList.add('revealed');
        slot.textContent = letter === '_' ? '?' : letter;
        wordContainer.appendChild(slot);
    }
    
    const wrong = currentGame.getWrongCount();
    const imgElement = document.getElementById('hangmanImage');
    if (hangmanImages[wrong]) {
        imgElement.src = hangmanImages[wrong];
    }
    
    const usedSpan = document.getElementById('usedLettersList');
    const usedLetters = currentGame.getGuessedLetters();
    if (usedLetters.length === 0) {
        usedSpan.innerHTML = '<em>None</em>';
    } else {
        usedSpan.innerHTML = usedLetters.map(l => `<span class="used-badge">${l}</span>`).join('');
    }
    
    document.getElementById('hintText').innerHTML = currentGame.getHint();
    
    const guessBtn = document.getElementById('guessBtn');
    const letterInput = document.getElementById('letterInput');
    if (!currentGame.isGameActive()) {
        guessBtn.disabled = true;
        letterInput.disabled = true;
    } else {
        guessBtn.disabled = false;
        letterInput.disabled = false;
        letterInput.focus();
    }
}

function setGameMessage(text, isError = false, isWinLose = false) {
    const msgDiv = document.getElementById('gameMessage');
    msgDiv.innerHTML = text;
    msgDiv.classList.remove('status-win', 'status-lose');
    if (isWinLose) {
        if (text.includes('CONGRATULATIONS') || text.includes('You win')) {
            msgDiv.classList.add('status-win');
        } else if (text.includes('GAME OVER') || text.includes('lost')) {
            msgDiv.classList.add('status-lose');
        }
    }
}

function handleGuess() {
    if (!currentGame || !currentGame.isGameActive()) {
        setGameMessage("Game finished! Press 'Play Again' for a new round.", true);
        return;
    }
    
    const inputField = document.getElementById('letterInput');
    let rawLetter = inputField.value.trim();
    if (rawLetter === "") {
        setGameMessage("Please enter a letter.", true);
        inputField.focus();
        return;
    }
    
    const letter = rawLetter[0];
    inputField.value = '';
    
    const result = currentGame.processGuess(letter);
    
    if (result.outcome === 'repeat' || result.outcome === 'invalid') {
        setGameMessage(result.message, true);
        refreshGameUI();
        inputField.focus();
        return;
    }
    
    refreshGameUI();
    setGameMessage(result.message, false);
    
    if (result.gameEnded) {
        document.getElementById('guessBtn').disabled = true;
        document.getElementById('letterInput').disabled = true;
        setGameMessage(result.message, false, true);
    } else {
        inputField.focus();
    }
}

async function loadWordsAndStart() {
    try {
        const response = await fetch('data/words.json');
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const data = await response.json();
        wordsLibrary = data.words;
        startNewGameRandom();
    } catch (err) {
        console.error(err);
        wordsLibrary = [
            { word: "JAVASCRIPT", hint: "Programming language of the web" },
            { word: "HANGMAN", hint: "Name of this game" },
            { word: "DEVELOPER", hint: "Someone who codes applications" },
            { "word": "ELEPHANT", "hint": "Large animal with trunk" },
            { "word": "TIGER", "hint": "Striped wild animal" },
              { "word": "MONKEY", "hint": "Climbs trees" },
            { "word": "GIRAFFE", "hint": "Long neck animal" },
            { "word": "PENGUIN", "hint": "Bird that cannot fly" },

            { "word": "FOOTBALL", "hint": "Popular sport" },
            { "word": "CRICKET", "hint": "Bat and ball game" },
            { "word": "TENNIS", "hint": "Played with racket" },
            { "word": "BASKETBALL", "hint": "Played with hoop" },
        ];
        startNewGameRandom();
        setGameMessage("Using default word list (words.json not found).", true);
    }
}

function startNewGameRandom() {
    if (!wordsLibrary.length) return;
    const randomIndex = Math.floor(Math.random() * wordsLibrary.length);
    const wordEntry = wordsLibrary[randomIndex];
    currentGame = new HangmanGame(wordEntry, 6);
    refreshGameUI();
    
    const guessBtn = document.getElementById('guessBtn');
    const letterInput = document.getElementById('letterInput');
    guessBtn.disabled = false;
    letterInput.disabled = false;
    letterInput.value = '';
    setGameMessage("🎯 New game! Guess a letter. You have 6 wrong attempts.", false);
    letterInput.focus();
    
    // JavaScript Animation (fade effect on word container)
    const wordDiv = document.getElementById('wordContainer');
    wordDiv.style.animation = 'none';
    wordDiv.offsetHeight;
    wordDiv.style.animation = 'fadeSlideUp 0.5s ease';
}

function resetGame() {
    if (wordsLibrary.length > 0) {
        startNewGameRandom();
    } else {
        loadWordsAndStart();
    }
}

// Event Listeners
document.addEventListener('DOMContentLoaded', () => {
    hangmanImages = initHangmanImages();
    
    const guessButton = document.getElementById('guessBtn');
    const playAgain = document.getElementById('playAgainBtn');
    const letterInput = document.getElementById('letterInput');
    
    guessButton.addEventListener('click', handleGuess);
    playAgain.addEventListener('click', resetGame);
    letterInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') {
            e.preventDefault();
            handleGuess();
        }
    });
    
    loadWordsAndStart();
});