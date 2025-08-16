// VocabMaster - English Vocabulary Learning App
class VocabMaster {
    constructor() {
        this.words = JSON.parse(localStorage.getItem('vocabWords')) || [];
        this.userProgress = JSON.parse(localStorage.getItem('userProgress')) || {};
        this.currentPracticeMode = 'translation';
        this.currentPracticeWords = [];
        this.currentQuestionIndex = 0;
        this.currentScore = 0;
        this.practiceResults = [];
        this.speechSynthesis = window.speechSynthesis;
        this.selectedWords = [];
        this.customQuizMode = false;
        this.mixedModeQuestions = [];
        this.currentTheme = localStorage.getItem('theme') || 'light';
        this.currentWordFilter = 'all';
        this.searchTerm = '';
        this.editingWordId = null;
        this.userStats = JSON.parse(localStorage.getItem('userStats')) || {
            dailyStreak: 0,
            lastPracticeDate: null,
            totalPracticeSessions: 0,
            wordsLearned: 0
        };
        
        this.init();
    }

    init() {
        this.setupEventListeners();
        this.initializeTheme();
        this.updateDailyStreak();
        this.updateDashboard();
        this.updateProgress();
        this.loadRecentWords();
    }

    setupEventListeners() {
        // Navigation
        document.querySelectorAll('.nav-tab').forEach(tab => {
            tab.addEventListener('click', (e) => {
                this.switchSection(e.target.closest('.nav-tab').dataset.section);
            });
        });

        // Add word form
        document.getElementById('add-word-form').addEventListener('submit', (e) => {
            e.preventDefault();
            this.addWord();
        });

        // Test pronunciation
        document.getElementById('test-pronunciation').addEventListener('click', () => {
            this.testPronunciation();
        });

        // Practice mode selection
        document.querySelectorAll('.mode-card').forEach(card => {
            card.addEventListener('click', (e) => {
                const mode = e.target.closest('.mode-card').dataset.mode;
                this.startPracticeMode(mode);
            });
        });

        // Practice controls
        document.getElementById('start-practice').addEventListener('click', () => {
            this.startPractice();
        });

        document.getElementById('submit-answer').addEventListener('click', () => {
            this.submitAnswer();
        });

        document.getElementById('skip-question').addEventListener('click', () => {
            this.skipQuestion();
        });

        document.getElementById('practice-again').addEventListener('click', () => {
            this.resetPractice();
        });

        // Progress filters
        document.getElementById('progress-level-filter').addEventListener('change', () => {
            this.updateProgress();
        });

        // Practice mode select
        document.getElementById('practice-mode-select').addEventListener('change', (e) => {
            this.currentPracticeMode = e.target.value;
        });

        // Practice tabs
        document.querySelectorAll('.practice-tab').forEach(tab => {
            tab.addEventListener('click', (e) => {
                this.switchPracticeTab(e.target.dataset.tab);
            });
        });

        // Custom quiz controls
        document.getElementById('select-all-words').addEventListener('click', () => {
            this.selectAllWords();
        });

        document.getElementById('clear-selection').addEventListener('click', () => {
            this.clearWordSelection();
        });

        document.getElementById('word-filter-level').addEventListener('change', () => {
            this.updateWordSelection();
        });

        document.getElementById('start-custom-quiz').addEventListener('click', () => {
            this.startCustomQuiz();
        });

        // Quiz settings change listeners
        document.querySelectorAll('#custom-quiz input[type="checkbox"]').forEach(checkbox => {
            checkbox.addEventListener('change', () => {
                this.updateQuizSummary();
            });
        });

        document.getElementById('questions-per-word').addEventListener('change', () => {
            this.updateQuizSummary();
        });

        // Theme toggle
        document.getElementById('theme-toggle-btn').addEventListener('click', () => {
            this.toggleTheme();
        });

        // Word search and filters
        document.getElementById('word-search').addEventListener('input', (e) => {
            this.searchTerm = e.target.value.toLowerCase();
            this.loadRecentWords();
        });

        document.querySelectorAll('.filter-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
                e.target.classList.add('active');
                this.currentWordFilter = e.target.dataset.filter;
                this.loadRecentWords();
            });
        });
    }

    switchSection(sectionName) {
        // Update nav tabs
        document.querySelectorAll('.nav-tab').forEach(tab => {
            tab.classList.remove('active');
        });
        document.querySelector(`[data-section="${sectionName}"]`).classList.add('active');

        // Update sections
        document.querySelectorAll('.section').forEach(section => {
            section.classList.remove('active');
        });
        document.getElementById(sectionName).classList.add('active');

        // Update section-specific content
        if (sectionName === 'dashboard') {
            this.updateDashboard();
            this.loadRecentWords();
        } else if (sectionName === 'progress') {
            this.updateProgress();
        } else if (sectionName === 'practice') {
            this.updateWordSelection();
        }
    }

    addWord() {
        const englishWord = document.getElementById('english-word').value.trim();
        const nativeTranslation = document.getElementById('native-translation').value.trim();
        const difficultyLevel = document.getElementById('difficulty-level').value;
        const pronunciation = document.getElementById('pronunciation').value.trim();
        const exampleSentence = document.getElementById('example-sentence').value.trim();

        if (!englishWord || !nativeTranslation || !difficultyLevel) {
            alert('Please fill in all required fields.');
            return;
        }

        if (this.editingWordId) {
            // Update existing word
            const wordIndex = this.words.findIndex(w => w.id === this.editingWordId);
            if (wordIndex !== -1) {
                this.words[wordIndex] = {
                    ...this.words[wordIndex],
                    english: englishWord.toLowerCase(),
                    native: nativeTranslation,
                    level: difficultyLevel,
                    pronunciation: pronunciation,
                    example: exampleSentence
                };
                alert('Word updated successfully!');
                this.editingWordId = null;
                document.querySelector('.btn-primary').textContent = 'Add Word';
            }
        } else {
            // Add new word
            const word = {
                id: Date.now().toString(),
                english: englishWord.toLowerCase(),
                native: nativeTranslation,
                level: difficultyLevel,
                pronunciation: pronunciation,
                example: exampleSentence,
                dateAdded: new Date().toISOString(),
                stats: {
                    timesShown: 0,
                    timesCorrect: 0,
                    lastPracticed: null
                }
            };

            this.words.push(word);
            alert('Word added successfully!');
        }

        this.saveWords();
        this.resetAddWordForm();
        this.updateDashboard();
        this.loadRecentWords();
        
        // Switch to dashboard
        this.switchSection('dashboard');
    }

    resetAddWordForm() {
        document.getElementById('add-word-form').reset();
        if (this.editingWordId) {
            this.editingWordId = null;
            document.querySelector('.btn-primary').textContent = 'Add Word';
        }
    }

    editWord(wordId) {
        const word = this.words.find(w => w.id === wordId);
        if (word) {
            // Fill form with word data
            document.getElementById('english-word').value = word.english;
            document.getElementById('native-translation').value = word.native;
            document.getElementById('difficulty-level').value = word.level;
            document.getElementById('pronunciation').value = word.pronunciation || '';
            document.getElementById('example-sentence').value = word.example || '';
            
            // Set editing mode
            this.editingWordId = wordId;
            document.querySelector('.btn-primary').textContent = 'Update Word';
            
            // Switch to add word section
            this.switchSection('add-word');
        }
    }

    deleteWord(wordId) {
        if (confirm('Are you sure you want to delete this word? This action cannot be undone.')) {
            this.words = this.words.filter(w => w.id !== wordId);
            this.saveWords();
            this.updateDashboard();
            this.loadRecentWords();
            alert('Word deleted successfully!');
        }
    }

    testPronunciation() {
        const englishWord = document.getElementById('english-word').value.trim();
        if (!englishWord) {
            alert('Please enter an English word first.');
            return;
        }
        this.speakWord(englishWord);
    }

    speakWord(word) {
        if (!this.speechSynthesis) {
            alert('Speech synthesis not supported in this browser.');
            return;
        }

        const utterance = new SpeechSynthesisUtterance(word);
        utterance.lang = 'en-US';
        utterance.rate = 0.8;
        utterance.pitch = 1;
        
        this.speechSynthesis.speak(utterance);
    }

    startPracticeMode(mode) {
        this.currentPracticeMode = mode;
        
        // Quick practice - directly start with limited words
        this.customQuizMode = false;
        this.currentPracticeWords = this.getWordsForPractice('');
        
        if (this.currentPracticeWords.length === 0) {
            alert('No words available for practice. Please add some words first.');
            return;
        }

        // Shuffle and limit to 5 words for quick practice
        this.currentPracticeWords = this.shuffleArray([...this.currentPracticeWords]).slice(0, 5);
        
        // For quick practice, always use single mode (not mixed)
        this.currentQuestionIndex = 0;
        this.currentScore = 0;
        this.practiceResults = [];
        
        document.getElementById('total-questions').textContent = this.currentPracticeWords.length;
        document.getElementById('practice-area').classList.remove('hidden');
        document.getElementById('practice-results').classList.add('hidden');
        
        this.switchSection('practice');
        this.showQuestion();
    }

    startPractice() {
        const levelFilter = document.getElementById('practice-level-filter').value;
        const mode = document.getElementById('practice-mode-select').value;
        
        this.currentPracticeMode = mode;
        this.customQuizMode = false;
        this.currentPracticeWords = this.getWordsForPractice(levelFilter);
        
        if (this.currentPracticeWords.length === 0) {
            alert('No words available for practice. Please add some words first.');
            return;
        }

        // Handle mixed mode
        if (mode === 'mixed') {
            this.setupMixedModeQuestions();
        } else {
            // Shuffle words
            this.currentPracticeWords = this.shuffleArray([...this.currentPracticeWords]);
            // Limit to 10 questions max
            this.currentPracticeWords = this.currentPracticeWords.slice(0, Math.min(10, this.currentPracticeWords.length));
        }
        
        this.currentQuestionIndex = 0;
        this.currentScore = 0;
        this.practiceResults = [];
        
        const totalQuestions = mode === 'mixed' ? this.mixedModeQuestions.length : this.currentPracticeWords.length;
        document.getElementById('total-questions').textContent = totalQuestions;
        document.getElementById('practice-area').classList.remove('hidden');
        document.getElementById('practice-results').classList.add('hidden');
        
        this.showQuestion();
    }

    setupMixedModeQuestions() {
        this.mixedModeQuestions = [];
        const modes = ['translation', 'listening', 'writing', 'reverse'];
        
        // Shuffle and limit words
        const shuffledWords = this.shuffleArray([...this.currentPracticeWords]).slice(0, 8);
        
        shuffledWords.forEach(word => {
            // Add 1-2 random question types per word
            const numQuestions = Math.random() < 0.6 ? 1 : 2;
            const availableModes = [...modes];
            
            for (let i = 0; i < numQuestions && availableModes.length > 0; i++) {
                const modeIndex = Math.floor(Math.random() * availableModes.length);
                const selectedMode = availableModes[modeIndex];
                availableModes.splice(modeIndex, 1);
                
                this.mixedModeQuestions.push({
                    word: word,
                    mode: selectedMode
                });
            }
        });
        
        // Shuffle the final question order
        this.mixedModeQuestions = this.shuffleArray(this.mixedModeQuestions);
    }

    getWordsForPractice(levelFilter) {
        let practiceWords = this.words;
        
        if (levelFilter) {
            practiceWords = practiceWords.filter(word => word.level === levelFilter);
        }

        // Prioritize words that need practice (spaced repetition)
        const now = new Date();
        practiceWords = practiceWords.sort((a, b) => {
            // Calculate priority score
            const aScore = this.calculatePracticeScore(a, now);
            const bScore = this.calculatePracticeScore(b, now);
            return bScore - aScore; // Higher score = higher priority
        });

        return practiceWords;
    }

    calculatePracticeScore(word, now) {
        let score = 0;
        
        // Never practiced = highest priority
        if (word.stats.timesShown === 0) return 100;
        
        // Low accuracy = high priority
        const accuracy = word.stats.timesCorrect / word.stats.timesShown;
        score += (1 - accuracy) * 50;
        
        // Time since last practice
        if (word.stats.lastPracticed) {
            const daysSince = (now - new Date(word.stats.lastPracticed)) / (1000 * 60 * 60 * 24);
            score += Math.min(daysSince * 5, 30); // Max 30 points for time
        } else {
            score += 30; // Never practiced
        }
        
        // Difficulty level bonus
        const levelBonus = { 'A1': 5, 'A2': 4, 'B1': 3, 'B2': 2, 'C1': 1 };
        score += levelBonus[word.level] || 0;
        
        return score;
    }

    showQuestion() {
        let word, questionMode;
        const totalQuestions = this.customQuizMode ? this.mixedModeQuestions.length : 
                              (this.currentPracticeMode === 'mixed' ? this.mixedModeQuestions.length : this.currentPracticeWords.length);

        if (this.currentQuestionIndex >= totalQuestions) {
            this.showResults();
            return;
        }

        if (this.customQuizMode || this.currentPracticeMode === 'mixed') {
            const questionData = this.mixedModeQuestions[this.currentQuestionIndex];
            word = questionData.word;
            questionMode = questionData.mode;
        } else {
            word = this.currentPracticeWords[this.currentQuestionIndex];
            questionMode = this.currentPracticeMode;
        }

        const questionContainer = document.getElementById('question-container');
        
        document.getElementById('question-number').textContent = this.currentQuestionIndex + 1;
        document.getElementById('current-score').textContent = this.currentScore;
        document.getElementById('current-word-level').textContent = word.level;
        document.getElementById('current-word-level').className = `level-badge ${word.level}`;
        
        // Hide feedback
        document.getElementById('feedback').classList.add('hidden');
        
        // Generate question based on mode
        questionContainer.innerHTML = this.generateQuestionForMode(word, questionMode);
        
        // Update word stats
        word.stats.timesShown++;
        this.saveWords();
    }

    generateQuestion(word) {
        return this.generateQuestionForMode(word, this.currentPracticeMode);
    }

    generateQuestionForMode(word, mode) {
        switch (mode) {
            case 'translation':
                return this.generateTranslationQuestion(word);
            case 'listening':
                return this.generateListeningQuestion(word);
            case 'writing':
                return this.generateWritingQuestion(word);
            case 'reverse':
                return this.generateReverseQuestion(word);
            default:
                return this.generateTranslationQuestion(word);
        }
    }

    generateTranslationQuestion(word) {
        const choices = this.generateChoices(word, 'native');
        return `
            <div class="question-text">What is the translation of "${word.english}"?</div>
            <div class="multiple-choice">
                ${choices.map(choice => 
                    `<button class="choice-btn" data-answer="${choice}">${choice}</button>`
                ).join('')}
            </div>
        `;
    }

    generateListeningQuestion(word) {
        setTimeout(() => this.speakWord(word.english), 500);
        return `
            <div class="question-text">Listen to the pronunciation and type the word:</div>
            <div class="audio-controls">
                <button class="audio-btn" onclick="app.speakWord('${word.english}')">
                    <i class="fas fa-volume-up"></i> Play Again
                </button>
            </div>
            <input type="text" class="answer-input" placeholder="Type the word you heard..." autocomplete="off">
        `;
    }

    generateWritingQuestion(word) {
        return `
            <div class="question-text">How do you spell "${word.native}"?</div>
            ${word.pronunciation ? `<div class="pronunciation-text">Pronunciation: ${word.pronunciation}</div>` : ''}
            <input type="text" class="answer-input" placeholder="Type the English word..." autocomplete="off">
        `;
    }

    generateReverseQuestion(word) {
        const choices = this.generateChoices(word, 'english');
        return `
            <div class="question-text">What is the English word for "${word.native}"?</div>
            <div class="multiple-choice">
                ${choices.map(choice => 
                    `<button class="choice-btn" data-answer="${choice}">${choice}</button>`
                ).join('')}
            </div>
        `;
    }

    generateChoices(correctWord, field) {
        const choices = [correctWord[field]];
        const otherWords = this.words.filter(w => w.id !== correctWord.id);
        
        while (choices.length < 4 && otherWords.length > 0) {
            const randomIndex = Math.floor(Math.random() * otherWords.length);
            const randomChoice = otherWords[randomIndex][field];
            
            if (!choices.includes(randomChoice)) {
                choices.push(randomChoice);
            }
            
            otherWords.splice(randomIndex, 1);
        }
        
        return this.shuffleArray(choices);
    }

    submitAnswer() {
        let word, questionMode;
        
        if (this.customQuizMode || this.currentPracticeMode === 'mixed') {
            const questionData = this.mixedModeQuestions[this.currentQuestionIndex];
            word = questionData.word;
            questionMode = questionData.mode;
        } else {
            word = this.currentPracticeWords[this.currentQuestionIndex];
            questionMode = this.currentPracticeMode;
        }

        let userAnswer = '';
        let isCorrect = false;

        // Get user answer based on question type
        const selectedChoice = document.querySelector('.choice-btn.selected');
        const answerInput = document.querySelector('.answer-input');

        if (selectedChoice) {
            userAnswer = selectedChoice.dataset.answer;
        } else if (answerInput) {
            userAnswer = answerInput.value.trim().toLowerCase();
        } else {
            alert('Please provide an answer.');
            return;
        }

        // Check if answer is correct based on question mode
        switch (questionMode) {
            case 'translation':
                isCorrect = userAnswer === word.native;
                break;
            case 'listening':
            case 'writing':
                isCorrect = userAnswer === word.english.toLowerCase();
                break;
            case 'reverse':
                isCorrect = userAnswer === word.english;
                break;
        }

        // Update stats
        if (isCorrect) {
            this.currentScore += 10;
            word.stats.timesCorrect++;
        }
        
        word.stats.lastPracticed = new Date().toISOString();
        
        this.practiceResults.push({
            word: word,
            userAnswer: userAnswer,
            isCorrect: isCorrect,
            mode: questionMode
        });

        this.showFeedback(isCorrect, word, userAnswer, questionMode);
        this.saveWords();
    }

    showFeedback(isCorrect, word, userAnswer, questionMode = null) {
        const feedback = document.getElementById('feedback');
        feedback.classList.remove('hidden', 'correct', 'incorrect');
        feedback.classList.add(isCorrect ? 'correct' : 'incorrect');
        
        const mode = questionMode || this.currentPracticeMode;
        let feedbackHTML = '';
        
        if (isCorrect) {
            feedbackHTML = `
                <div style="font-size: 1.2rem; margin-bottom: 1rem;">
                    <i class="fas fa-check-circle"></i> Correct!
                </div>
            `;
        } else {
            feedbackHTML = `
                <div style="font-size: 1.2rem; margin-bottom: 1rem;">
                    <i class="fas fa-times-circle"></i> Incorrect
                </div>
                <div>Your answer: <strong>${userAnswer}</strong></div>
                <div>Correct answer: <strong>${this.getCorrectAnswerForMode(word, mode)}</strong></div>
            `;
        }
        
        // Add question type indicator for mixed mode
        if (this.customQuizMode || this.currentPracticeMode === 'mixed') {
            const modeNames = {
                'translation': 'Translation',
                'listening': 'Listening',
                'writing': 'Writing', 
                'reverse': 'Reverse Translation'
            };
            feedbackHTML = `<div style="margin-bottom: 1rem; color: #667eea; font-weight: 600;">
                Question Type: ${modeNames[mode]}
            </div>` + feedbackHTML;
        }
        
        // Add additional word info
        feedbackHTML += `
            <div style="margin-top: 1rem; padding-top: 1rem; border-top: 1px solid #ddd;">
                <div><strong>English:</strong> ${word.english}</div>
                <div><strong>Translation:</strong> ${word.native}</div>
                ${word.pronunciation ? `<div><strong>Pronunciation:</strong> ${word.pronunciation}</div>` : ''}
                ${word.example ? `<div class="example-sentence">"${word.example}"</div>` : ''}
                <button class="audio-btn" style="margin-top: 0.5rem;" onclick="app.speakWord('${word.english}')">
                    <i class="fas fa-volume-up"></i> Pronounce
                </button>
            </div>
        `;
        
        feedback.innerHTML = feedbackHTML;
        
        // Auto advance after 3 seconds
        setTimeout(() => {
            this.nextQuestion();
        }, 3000);
    }

    getCorrectAnswer(word) {
        return this.getCorrectAnswerForMode(word, this.currentPracticeMode);
    }

    getCorrectAnswerForMode(word, mode) {
        switch (mode) {
            case 'translation':
                return word.native;
            case 'listening':
            case 'writing':
                return word.english;
            case 'reverse':
                return word.english;
            default:
                return word.native;
        }
    }

    skipQuestion() {
        this.nextQuestion();
    }

    nextQuestion() {
        this.currentQuestionIndex++;
        this.showQuestion();
    }

    showResults() {
        document.getElementById('practice-area').classList.add('hidden');
        document.getElementById('practice-results').classList.remove('hidden');
        
        const correctAnswers = this.practiceResults.filter(result => result.isCorrect).length;
        const incorrectAnswers = this.practiceResults.length - correctAnswers;
        
        document.getElementById('final-score').textContent = this.currentScore;
        document.getElementById('correct-answers').textContent = correctAnswers;
        document.getElementById('incorrect-answers').textContent = incorrectAnswers;
        
        // Update user stats and streak
        this.updateUserStats();
        this.updateStreakAfterPractice();
    }

    resetPractice() {
        document.getElementById('practice-area').classList.add('hidden');
        document.getElementById('practice-results').classList.add('hidden');
        this.currentQuestionIndex = 0;
        this.currentScore = 0;
        this.practiceResults = [];
    }

    updateUserStats() {
        if (!this.userProgress.totalSessions) {
            this.userProgress = {
                totalSessions: 0,
                totalScore: 0,
                currentStreak: 0,
                bestStreak: 0,
                lastPracticeDate: null
            };
        }
        
        this.userProgress.totalSessions++;
        this.userProgress.totalScore += this.currentScore;
        
        const today = new Date().toDateString();
        const lastPractice = this.userProgress.lastPracticeDate;
        
        if (lastPractice === today) {
            // Same day, no streak change
        } else if (lastPractice === new Date(Date.now() - 86400000).toDateString()) {
            // Yesterday, continue streak
            this.userProgress.currentStreak++;
        } else {
            // Streak broken or first time
            this.userProgress.currentStreak = 1;
        }
        
        this.userProgress.bestStreak = Math.max(this.userProgress.bestStreak, this.userProgress.currentStreak);
        this.userProgress.lastPracticeDate = today;
        
        localStorage.setItem('userProgress', JSON.stringify(this.userProgress));
        this.updateDashboard();
    }

    updateDashboard() {
        // Update header stats
        document.getElementById('total-score').textContent = this.userProgress.totalScore || 0;
        document.getElementById('streak-count').textContent = this.userProgress.currentStreak || 0;
        
        // Update quick stats
        document.getElementById('total-words').textContent = this.words.length;
        
        const masteredWords = this.words.filter(word => {
            const accuracy = word.stats.timesShown > 0 ? (word.stats.timesCorrect / word.stats.timesShown) : 0;
            return accuracy >= 0.8 && word.stats.timesShown >= 3;
        }).length;
        
        document.getElementById('mastered-words').textContent = masteredWords;
        
        const totalAttempts = this.words.reduce((sum, word) => sum + word.stats.timesShown, 0);
        const totalCorrect = this.words.reduce((sum, word) => sum + word.stats.timesCorrect, 0);
        const accuracyRate = totalAttempts > 0 ? Math.round((totalCorrect / totalAttempts) * 100) : 0;
        
        document.getElementById('accuracy-rate').textContent = `${accuracyRate}%`;
    }

    loadRecentWords() {
        const recentWordsList = document.getElementById('recent-words-list');
        
        if (this.words.length === 0) {
            recentWordsList.innerHTML = `
                <div class="empty-state">
                    <i class="fas fa-book-open"></i>
                    <p>No words added yet. Start by adding your first vocabulary word!</p>
                </div>
            `;
            return;
        }
        
        let filteredWords = [...this.words];
        
        // Apply search filter
        if (this.searchTerm) {
            filteredWords = filteredWords.filter(word => 
                word.english.toLowerCase().includes(this.searchTerm) ||
                word.native.toLowerCase().includes(this.searchTerm)
            );
        }
        
        // Apply category filter
        switch (this.currentWordFilter) {
            case 'recent':
                filteredWords = filteredWords
                    .sort((a, b) => new Date(b.dateAdded) - new Date(a.dateAdded))
                    .slice(0, 10);
                break;
            case 'practicing':
                filteredWords = filteredWords.filter(word => {
                    const accuracy = word.stats.timesShown > 0 ? (word.stats.timesCorrect / word.stats.timesShown) : 0;
                    return word.stats.timesShown > 0 && accuracy < 0.8;
                });
                break;
            case 'mastered':
                filteredWords = filteredWords.filter(word => {
                    const accuracy = word.stats.timesShown > 0 ? (word.stats.timesCorrect / word.stats.timesShown) : 0;
                    return accuracy >= 0.8 && word.stats.timesShown >= 3;
                });
                break;
            default: // 'all'
                filteredWords = filteredWords.sort((a, b) => new Date(b.dateAdded) - new Date(a.dateAdded));
                break;
        }
        
        if (filteredWords.length === 0) {
            recentWordsList.innerHTML = `
                <div class="empty-state">
                    <i class="fas fa-search"></i>
                    <p>No words found matching your criteria.</p>
                </div>
            `;
            return;
        }
        
        recentWordsList.innerHTML = filteredWords.map(word => {
            const accuracy = word.stats.timesShown > 0 ? Math.round((word.stats.timesCorrect / word.stats.timesShown) * 100) : 0;
            const accuracyClass = accuracy >= 80 ? 'high' : accuracy >= 50 ? 'medium' : 'low';
            
            return `
                <div class="word-card enhanced">
                    <div class="word-info">
                        <h4>${word.english}</h4>
                        <p>${word.native}</p>
                        ${word.example ? `<small class="word-example">"${word.example}"</small>` : ''}
                    </div>
                    <div class="word-actions">
                        <span class="level-badge ${word.level}">${word.level}</span>
                        ${word.stats.timesShown > 0 ? `<span class="accuracy-badge ${accuracyClass}">${accuracy}%</span>` : ''}
                        <button class="audio-btn-small" onclick="app.speakWord('${word.english}')">
                            <i class="fas fa-volume-up"></i>
                        </button>
                        <button class="edit-btn-small" onclick="app.editWord('${word.id}')" title="Edit word">
                            <i class="fas fa-edit"></i>
                        </button>
                        <button class="delete-btn-small" onclick="app.deleteWord('${word.id}')" title="Delete word">
                            <i class="fas fa-trash"></i>
                        </button>
                    </div>
                </div>
            `;
        }).join('');
    }

    updateProgress() {
        const levelFilter = document.getElementById('progress-level-filter').value;
        let filteredWords = this.words;
        
        if (levelFilter) {
            filteredWords = filteredWords.filter(word => word.level === levelFilter);
        }
        
        // Overall progress
        const masteredWords = filteredWords.filter(word => {
            const accuracy = word.stats.timesShown > 0 ? (word.stats.timesCorrect / word.stats.timesShown) : 0;
            return accuracy >= 0.8 && word.stats.timesShown >= 3;
        }).length;
        
        const overallPercentage = filteredWords.length > 0 ? Math.round((masteredWords / filteredWords.length) * 100) : 0;
        document.getElementById('overall-progress').style.width = `${overallPercentage}%`;
        document.getElementById('overall-percentage').textContent = `${overallPercentage}%`;
        
        // Level progress
        this.updateLevelProgress();
        
        // Word details
        this.updateWordDetails(filteredWords);
    }

    updateLevelProgress() {
        const levels = ['A1', 'A2', 'B1', 'B2', 'C1'];
        const levelProgressBars = document.getElementById('level-progress-bars');
        
        levelProgressBars.innerHTML = levels.map(level => {
            const levelWords = this.words.filter(word => word.level === level);
            const masteredLevelWords = levelWords.filter(word => {
                const accuracy = word.stats.timesShown > 0 ? (word.stats.timesCorrect / word.stats.timesShown) : 0;
                return accuracy >= 0.8 && word.stats.timesShown >= 3;
            }).length;
            
            const percentage = levelWords.length > 0 ? Math.round((masteredLevelWords / levelWords.length) * 100) : 0;
            
            return `
                <div class="level-bar">
                    <span class="level-badge ${level}">${level}</span>
                    <div class="progress-bar">
                        <div class="progress-fill" style="width: ${percentage}%"></div>
                    </div>
                    <span class="percentage">${percentage}%</span>
                </div>
            `;
        }).join('');
    }

    updateWordDetails(words) {
        const progressWordList = document.getElementById('progress-word-list');
        
        if (words.length === 0) {
            progressWordList.innerHTML = `
                <div class="empty-state">
                    <i class="fas fa-chart-line"></i>
                    <p>No words to display for the selected filter.</p>
                </div>
            `;
            return;
        }
        
        progressWordList.innerHTML = words.map(word => {
            const accuracy = word.stats.timesShown > 0 ? Math.round((word.stats.timesCorrect / word.stats.timesShown) * 100) : 0;
            const accuracyClass = accuracy >= 80 ? 'high' : accuracy >= 50 ? 'medium' : 'low';
            
            return `
                <div class="progress-word-card">
                    <div class="word-progress-info">
                        <h4>${word.english} - ${word.native}</h4>
                        <p>Practiced ${word.stats.timesShown} times</p>
                    </div>
                    <div class="word-progress-stats">
                        <span class="level-badge ${word.level}">${word.level}</span>
                        <span class="accuracy-badge ${accuracyClass}">${accuracy}%</span>
                    </div>
                </div>
            `;
        }).join('');
    }

    shuffleArray(array) {
        const shuffled = [...array];
        for (let i = shuffled.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
        }
        return shuffled;
    }

    saveWords() {
        localStorage.setItem('vocabWords', JSON.stringify(this.words));
    }

    updateDailyStreak() {
        const today = new Date().toDateString();
        const lastPracticeDate = this.userStats.lastPracticeDate;
        
        if (lastPracticeDate) {
            const daysDiff = Math.floor((new Date(today) - new Date(lastPracticeDate)) / (1000 * 60 * 60 * 24));
            
            if (daysDiff > 1) {
                // Streak broken
                this.userStats.dailyStreak = 0;
            }
        }
        
        document.getElementById('daily-streak').textContent = this.userStats.dailyStreak;
    }

    updateStreakAfterPractice() {
        const today = new Date().toDateString();
        const lastPracticeDate = this.userStats.lastPracticeDate;
        
        if (lastPracticeDate !== today) {
            this.userStats.dailyStreak += 1;
            this.userStats.lastPracticeDate = today;
            this.userStats.totalPracticeSessions += 1;
            this.saveUserStats();
            document.getElementById('daily-streak').textContent = this.userStats.dailyStreak;
        }
    }

    saveUserStats() {
        localStorage.setItem('userStats', JSON.stringify(this.userStats));
    }

    exportVocabulary() {
        const data = {
            words: this.words,
            userStats: this.userStats,
            exportDate: new Date().toISOString(),
            version: "1.0"
        };
        
        const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `vocabulary_backup_${new Date().toISOString().split('T')[0]}.json`;
        a.click();
        URL.revokeObjectURL(url);
        
        alert('Vocabulary exported successfully!');
    }

    importVocabulary(event) {
        const file = event.target.files[0];
        if (!file) return;
        
        const reader = new FileReader();
        reader.onload = (e) => {
            try {
                const data = JSON.parse(e.target.result);
                
                if (data.words && Array.isArray(data.words)) {
                    const confirmed = confirm(`Import ${data.words.length} words? This will merge with your existing vocabulary.`);
                    if (confirmed) {
                        // Merge words (avoid duplicates by English word)
                        const existingWords = new Set(this.words.map(w => w.english.toLowerCase()));
                        const newWords = data.words.filter(w => !existingWords.has(w.english.toLowerCase()));
                        
                        this.words = [...this.words, ...newWords];
                        this.saveWords();
                        this.updateDashboard();
                        this.loadRecentWords();
                        
                        alert(`Successfully imported ${newWords.length} new words!`);
                    }
                } else {
                    alert('Invalid file format. Please select a valid vocabulary backup file.');
                }
            } catch (error) {
                alert('Error reading file. Please ensure it\'s a valid JSON backup.');
            }
        };
        reader.readAsText(file);
        
        // Clear the input
        event.target.value = '';
    }

    showWordOfTheDay() {
        if (this.words.length === 0) {
            alert('Add some vocabulary words first!');
            return;
        }
        
        // Select a word that needs practice or random word
        const now = new Date();
        const wordsWithScore = this.words.map(word => ({
            word,
            score: this.calculatePracticeScore(word, now)
        }));
        
        // Pick from top 5 words that need practice
        wordsWithScore.sort((a, b) => b.score - a.score);
        const candidateWords = wordsWithScore.slice(0, Math.min(5, wordsWithScore.length));
        const selectedWord = candidateWords[Math.floor(Math.random() * candidateWords.length)].word;
        
        const accuracy = selectedWord.stats.timesShown > 0 ? 
            Math.round((selectedWord.stats.timesCorrect / selectedWord.stats.timesShown) * 100) : 0;
        
        alert(`📚 Word of the Day: "${selectedWord.english}"\n\n` +
              `Translation: ${selectedWord.native}\n` +
              `Level: ${selectedWord.level}\n` +
              `Your accuracy: ${accuracy}%\n` +
              `${selectedWord.example ? `Example: "${selectedWord.example}"` : ''}`);
        
        // Speak the word
        this.speakWord(selectedWord.english);
    }

    practiceWeakWords() {
        // Find words with low accuracy or never practiced
        const weakWords = this.words.filter(word => {
            if (word.stats.timesShown === 0) return true;
            const accuracy = word.stats.timesCorrect / word.stats.timesShown;
            return accuracy < 0.6 && word.stats.timesShown >= 2;
        });
        
        if (weakWords.length === 0) {
            alert('Great job! You don\'t have any weak words that need extra practice.');
            return;
        }
        
        // Start practice with weak words
        this.currentPracticeMode = 'mixed';
        this.customQuizMode = false;
        this.currentPracticeWords = this.shuffleArray([...weakWords]).slice(0, Math.min(8, weakWords.length));
        
        this.setupMixedModeQuestions();
        this.currentQuestionIndex = 0;
        this.currentScore = 0;
        this.practiceResults = [];
        
        document.getElementById('total-questions').textContent = this.mixedModeQuestions.length;
        document.getElementById('practice-area').classList.remove('hidden');
        document.getElementById('practice-results').classList.add('hidden');
        
        this.switchSection('practice');
        this.showQuestion();
        
        alert(`Starting focused practice with ${this.currentPracticeWords.length} words that need improvement!`);
    }

    // Custom Quiz Methods
    switchPracticeTab(tabName) {
        // Update tab buttons
        document.querySelectorAll('.practice-tab').forEach(tab => {
            tab.classList.remove('active');
        });
        document.querySelector(`[data-tab="${tabName}"]`).classList.add('active');

        // Update tab content
        document.querySelectorAll('.practice-tab-content').forEach(content => {
            content.classList.remove('active');
        });
        document.getElementById(tabName).classList.add('active');

        if (tabName === 'custom-quiz') {
            this.updateWordSelection();
        }
    }

    updateWordSelection() {
        const levelFilter = document.getElementById('word-filter-level').value;
        const wordSelectionList = document.getElementById('word-selection-list');
        
        let filteredWords = this.words;
        if (levelFilter) {
            filteredWords = filteredWords.filter(word => word.level === levelFilter);
        }

        if (filteredWords.length === 0) {
            wordSelectionList.innerHTML = `
                <div class="empty-state">
                    <i class="fas fa-book-open"></i>
                    <p>No words available. Please add some vocabulary words first!</p>
                </div>
            `;
            return;
        }

        wordSelectionList.innerHTML = filteredWords.map(word => `
            <div class="word-selection-card" data-word-id="${word.id}">
                <input type="checkbox" id="word-${word.id}">
                <div class="word-selection-info">
                    <h5>${word.english}</h5>
                    <p>${word.native} • <span class="level-badge ${word.level}">${word.level}</span></p>
                </div>
            </div>
        `).join('');

        this.setupWordSelectionListeners();
        this.updateQuizSummary();
    }

    setupWordSelectionListeners() {
        document.querySelectorAll('.word-selection-card').forEach(card => {
            const checkbox = card.querySelector('input[type="checkbox"]');
            
            card.addEventListener('click', (e) => {
                if (e.target.type !== 'checkbox') {
                    checkbox.checked = !checkbox.checked;
                }
                this.toggleWordSelection(card, checkbox.checked);
            });

            checkbox.addEventListener('change', () => {
                this.toggleWordSelection(card, checkbox.checked);
            });
        });
    }

    toggleWordSelection(card, isSelected) {
        if (isSelected) {
            card.classList.add('selected');
        } else {
            card.classList.remove('selected');
        }
        this.updateQuizSummary();
    }

    selectAllWords() {
        document.querySelectorAll('.word-selection-card').forEach(card => {
            const checkbox = card.querySelector('input[type="checkbox"]');
            checkbox.checked = true;
            card.classList.add('selected');
        });
        this.updateQuizSummary();
    }

    clearWordSelection() {
        document.querySelectorAll('.word-selection-card').forEach(card => {
            const checkbox = card.querySelector('input[type="checkbox"]');
            checkbox.checked = false;
            card.classList.remove('selected');
        });
        this.updateQuizSummary();
    }

    updateQuizSummary() {
        const selectedCheckboxes = document.querySelectorAll('.word-selection-card input[type="checkbox"]:checked');
        const selectedCount = selectedCheckboxes.length;
        
        // Get selected quiz types
        const selectedTypes = [];
        if (document.getElementById('quiz-translation').checked) selectedTypes.push('translation');
        if (document.getElementById('quiz-listening').checked) selectedTypes.push('listening');
        if (document.getElementById('quiz-writing').checked) selectedTypes.push('writing');
        if (document.getElementById('quiz-reverse').checked) selectedTypes.push('reverse');
        
        const questionsPerWord = parseInt(document.getElementById('questions-per-word').value);
        let totalQuestions = 0;
        
        if (questionsPerWord === 4) {
            totalQuestions = selectedCount * selectedTypes.length;
        } else {
            totalQuestions = selectedCount * Math.min(questionsPerWord, selectedTypes.length);
        }

        document.getElementById('selected-count').textContent = selectedCount;
        document.getElementById('total-questions').textContent = totalQuestions;
        
        const startButton = document.getElementById('start-custom-quiz');
        startButton.disabled = selectedCount === 0 || selectedTypes.length === 0;
    }

    startCustomQuiz() {
        const selectedCheckboxes = document.querySelectorAll('.word-selection-card input[type="checkbox"]:checked');
        this.selectedWords = Array.from(selectedCheckboxes).map(checkbox => {
            const wordId = checkbox.id.replace('word-', '');
            return this.words.find(word => word.id === wordId);
        });

        if (this.selectedWords.length === 0) {
            alert('Please select at least one word for the quiz.');
            return;
        }

        // Get selected quiz types
        const selectedTypes = [];
        if (document.getElementById('quiz-translation').checked) selectedTypes.push('translation');
        if (document.getElementById('quiz-listening').checked) selectedTypes.push('listening');
        if (document.getElementById('quiz-writing').checked) selectedTypes.push('writing');
        if (document.getElementById('quiz-reverse').checked) selectedTypes.push('reverse');

        if (selectedTypes.length === 0) {
            alert('Please select at least one quiz type.');
            return;
        }

        this.setupCustomQuizQuestions(selectedTypes);
        this.customQuizMode = true;
        this.currentQuestionIndex = 0;
        this.currentScore = 0;
        this.practiceResults = [];

        document.getElementById('total-questions').textContent = this.mixedModeQuestions.length;
        document.getElementById('practice-area').classList.remove('hidden');
        document.getElementById('practice-results').classList.add('hidden');
        
        this.showQuestion();
    }

    setupCustomQuizQuestions(selectedTypes) {
        this.mixedModeQuestions = [];
        const questionsPerWord = parseInt(document.getElementById('questions-per-word').value);

        this.selectedWords.forEach(word => {
            let wordQuestions = [...selectedTypes];
            
            if (questionsPerWord === 4) {
                // Use all selected types
                wordQuestions = [...selectedTypes];
            } else {
                // Randomly select the specified number of question types
                wordQuestions = this.shuffleArray([...selectedTypes]).slice(0, Math.min(questionsPerWord, selectedTypes.length));
            }

            wordQuestions.forEach(type => {
                this.mixedModeQuestions.push({
                    word: word,
                    mode: type
                });
            });
        });

        // Shuffle all questions
        this.mixedModeQuestions = this.shuffleArray(this.mixedModeQuestions);
    }

    // Theme Methods
    initializeTheme() {
        document.documentElement.setAttribute('data-theme', this.currentTheme);
        this.updateThemeIcon();
    }

    toggleTheme() {
        this.currentTheme = this.currentTheme === 'light' ? 'dark' : 'light';
        document.documentElement.setAttribute('data-theme', this.currentTheme);
        localStorage.setItem('theme', this.currentTheme);
        this.updateThemeIcon();
    }

    updateThemeIcon() {
        const themeIcon = document.querySelector('#theme-toggle-btn i');
        if (this.currentTheme === 'dark') {
            themeIcon.className = 'fas fa-sun';
        } else {
            themeIcon.className = 'fas fa-moon';
        }
    }
}

// Initialize the app when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    window.app = new VocabMaster();
    
    // Setup choice button event delegation
    document.addEventListener('click', (e) => {
        if (e.target.classList.contains('choice-btn')) {
            // Remove selection from other choices
            document.querySelectorAll('.choice-btn').forEach(btn => {
                btn.classList.remove('selected');
            });
            // Select clicked choice
            e.target.classList.add('selected');
        }
    });
    
    // Setup enter key for answer submission
    document.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') {
            const answerInput = document.querySelector('.answer-input');
            const submitBtn = document.getElementById('submit-answer');
            
            if (answerInput && answerInput === document.activeElement && submitBtn && !submitBtn.disabled) {
                app.submitAnswer();
            }
        }
    });
});
