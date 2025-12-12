// Global state
let translationHistory = [];
let translationCount = 0;
let currentTheme = 'dark';

// Initialize app
document.addEventListener('DOMContentLoaded', () => {
    loadHistory();
    updateCharCount();
    loadTheme();
    
    // Auto-resize textareas
    document.querySelectorAll('.text-area').forEach(textarea => {
        textarea.addEventListener('input', () => {
            textarea.style.height = 'auto';
            textarea.style.height = textarea.scrollHeight + 'px';
        });
    });

    // Real-time character count
    document.getElementById('inputText').addEventListener('input', updateCharCount);
});

// Update character count
function updateCharCount() {
    const input = document.getElementById('inputText').value;
    const count = input.length;
    document.getElementById('sourceCount').textContent = count;
    
    const sourceCount = document.getElementById('sourceCount');
    if (count > 4500) {
        sourceCount.style.color = '#f59e0b';
    } else if (count > 4800) {
        sourceCount.style.color = '#ef4444';
    } else {
        sourceCount.style.color = '';
    }
}

// Translate text with enhanced features
async function translateText() {
    const text = document.getElementById('inputText').value.trim();
    const src = document.getElementById('fromLang').value;
    const dest = document.getElementById('toLang').value;

    if (!text) {
        showToast('Please enter text to translate!', 'error');
        return;
    }

    if (text.length > 5000) {
        showToast('⚠️ Maximum 5000 characters allowed!', 'error');
        return;
    }

    if (src !== 'auto' && src === dest) {
        showToast('Source and target languages cannot be the same!', 'error');
        return;
    }

    showLoading(true);
    setStatus('Translating...');

    try {
        const response = await fetch('/translate', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ text, src, dest })
        });

        const data = await response.json();

        if (data.error) {
            showToast('Error: ' + data.error, 'error');
        } else {
            const outputText = document.getElementById('outputText');
            outputText.value = data.translated_text;
            
            // Update output character count
            document.getElementById('outputCount').textContent = data.translated_char_count;
            
            // Animate output
            outputText.style.animation = 'none';
            setTimeout(() => {
                outputText.style.animation = 'slideUp 0.5s ease-out';
            }, 10);

            // Update translation count
            translationCount++;
            document.getElementById('translationCount').textContent = translationCount;

            // Save to history
            saveToHistory(text, data.translated_text, src, dest);

            showToast('Translation completed successfully!', 'success');
            setStatus('Translation complete');
        }
    } catch (err) {
        console.error(err);
        showToast('Translation failed! Please try again.', 'error');
        setStatus('Translation failed');
    } finally {
        showLoading(false);
    }
}

// Text-to-speech for output
async function speakText() {
    const text = document.getElementById('outputText').value.trim();
    const lang = document.getElementById('toLang').value;

    if (!text) {
        showToast('No text to speak!', 'error');
        return;
    }

    showLoading(true);
    setStatus('Generating speech...');

    try {
        const response = await fetch('/speak', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ text, lang })
        });

        const data = await response.json();
        
        if (data.error) {
            showToast('Error: ' + data.error, 'error');
        } else if (data.file) {
            const outputDiv = document.getElementById('outputAudio');
            outputDiv.style.display = 'block';
            outputDiv.innerHTML = `
                <audio controls autoplay>
                    <source src="${data.file}" type="audio/mpeg">
                    Your browser does not support audio playback.
                </audio>
                <a href="${data.file}" download="translation_${Date.now()}.mp3">
                    <i class="fas fa-download"></i> Download Audio
                </a>
            `;
            showToast('Audio generated successfully!', 'success');
        }
    } catch (err) {
        console.error(err);
        showToast('Text-to-speech failed!', 'error');
    } finally {
        showLoading(false);
        setStatus('Ready to translate');
    }
}

// Text-to-speech for source
async function speakSource() {
    const text = document.getElementById('inputText').value.trim();
    const lang = document.getElementById('fromLang').value;

    if (!text) {
        showToast('No text to speak!', 'error');
        return;
    }

    if (lang === 'auto') {
        showToast('Please select a specific source language for speech', 'error');
        return;
    }

    showLoading(true);
    setStatus('Generating speech...');

    try {
        const response = await fetch('/speak', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ text, lang })
        });

        const data = await response.json();
        
        if (data.error) {
            showToast('Error: ' + data.error, 'error');
        } else if (data.file) {
            const sourceDiv = document.getElementById('sourceAudio');
            sourceDiv.style.display = 'block';
            sourceDiv.innerHTML = `
                <audio controls autoplay>
                    <source src="${data.file}" type="audio/mpeg">
                    Your browser does not support audio playback.
                </audio>
                <a href="${data.file}" download="source_${Date.now()}.mp3">
                    <i class="fas fa-download"></i> Download Audio
                </a>
            `;
            showToast('Audio generated successfully!', 'success');
        }
    } catch (err) {
        console.error(err);
        showToast('Text-to-speech failed!', 'error');
    } finally {
        showLoading(false);
        setStatus('Ready to translate');
    }
}

// Copy functions
function copySource() {
    const text = document.getElementById('inputText');
    if (!text.value) {
        showToast('No text to copy!', 'error');
        return;
    }
    text.select();
    navigator.clipboard.writeText(text.value);
    showToast('Source text copied to clipboard!', 'success');
}

function copyOutput() {
    const text = document.getElementById('outputText');
    if (!text.value) {
        showToast('No text to copy!', 'error');
        return;
    }
    text.select();
    navigator.clipboard.writeText(text.value);
    showToast('Translation copied to clipboard!', 'success');
}

// Clear functions
function clearSource() {
    document.getElementById('inputText').value = '';
    document.getElementById('sourceAudio').innerHTML = '';
    document.getElementById('sourceAudio').style.display = 'none';
    updateCharCount();
    showToast('Source text cleared', 'success');
}

function clearOutput() {
    document.getElementById('outputText').value = '';
    document.getElementById('outputAudio').innerHTML = '';
    document.getElementById('outputAudio').style.display = 'none';
    document.getElementById('outputCount').textContent = '0';
    showToast('Translation cleared', 'success');
}

// Download translation as text file
function downloadTranslation() {
    const text = document.getElementById('outputText').value;
    if (!text) {
        showToast('No translation to download!', 'error');
        return;
    }

    const blob = new Blob([text], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `translation_${Date.now()}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    showToast('Translation downloaded!', 'success');
}

// Swap languages
document.getElementById('swapBtn').addEventListener('click', () => {
    const fromLang = document.getElementById('fromLang');
    const toLang = document.getElementById('toLang');
    const inputText = document.getElementById('inputText');
    const outputText = document.getElementById('outputText');

    if (fromLang.value === 'auto') {
        showToast('Cannot swap with auto-detect', 'error');
        return;
    }

    // Swap language selections
    const tempLang = fromLang.value;
    fromLang.value = toLang.value;
    toLang.value = tempLang;

    // Swap text content
    const tempText = inputText.value;
    inputText.value = outputText.value;
    outputText.value = tempText;

    updateCharCount();
    document.getElementById('outputCount').textContent = outputText.value.length;
    
    showToast('Languages swapped!', 'success');
});

// History management
function saveToHistory(sourceText, translatedText, fromLang, toLang) {
    const historyItem = {
        source: sourceText.substring(0, 100) + (sourceText.length > 100 ? '...' : ''),
        translation: translatedText.substring(0, 100) + (translatedText.length > 100 ? '...' : ''),
        from: fromLang,
        to: toLang,
        timestamp: new Date().toLocaleString()
    };

    translationHistory.unshift(historyItem);
    
    // Keep only last 20 items
    if (translationHistory.length > 20) {
        translationHistory = translationHistory.slice(0, 20);
    }

    localStorage.setItem('translationHistory', JSON.stringify(translationHistory));
}

function loadHistory() {
    const saved = localStorage.getItem('translationHistory');
    if (saved) {
        translationHistory = JSON.parse(saved);
    }
    
    const savedCount = localStorage.getItem('translationCount');
    if (savedCount) {
        translationCount = parseInt(savedCount);
        document.getElementById('translationCount').textContent = translationCount;
    }
}

function toggleHistory() {
    const panel = document.getElementById('historyPanel');
    const isVisible = panel.style.display !== 'none';
    
    if (isVisible) {
        panel.style.display = 'none';
    } else {
        panel.style.display = 'block';
        displayHistory();
    }
}

function displayHistory() {
    const content = document.getElementById('historyContent');
    
    if (translationHistory.length === 0) {
        content.innerHTML = '<p class="empty-state">No translation history yet</p>';
        return;
    }

    content.innerHTML = translationHistory.map((item, index) => `
        <div class="history-item" onclick="loadFromHistory(${index})">
            <div class="history-item-header">
                <span class="history-langs">
                    <i class="fas fa-language"></i> ${item.from} → ${item.to}
                </span>
                <span class="history-time">
                    <i class="far fa-clock"></i> ${item.timestamp}
                </span>
            </div>
            <div class="history-text">
                <strong>Source:</strong> ${item.source}
            </div>
            <div class="history-text">
                <strong>Translation:</strong> ${item.translation}
            </div>
        </div>
    `).join('');
}

function loadFromHistory(index) {
    const item = translationHistory[index];
    document.getElementById('fromLang').value = item.from;
    document.getElementById('toLang').value = item.to;
    // Note: We only have truncated text in history, so we just close the panel
    toggleHistory();
    showToast('Languages loaded from history', 'success');
}

// Theme toggle
function toggleTheme() {
    currentTheme = currentTheme === 'dark' ? 'light' : 'dark';
    document.body.classList.toggle('light-theme');
    localStorage.setItem('theme', currentTheme);
    
    const icon = document.querySelector('.quick-btn i.fa-moon');
    if (icon) {
        icon.className = currentTheme === 'dark' ? 'fas fa-moon' : 'fas fa-sun';
    }
    
    showToast(`Switched to ${currentTheme} theme`, 'success');
}

function loadTheme() {
    const saved = localStorage.getItem('theme');
    if (saved) {
        currentTheme = saved;
        if (currentTheme === 'light') {
            document.body.classList.add('light-theme');
            const icon = document.querySelector('.quick-btn i.fa-moon');
            if (icon) icon.className = 'fas fa-sun';
        }
    }
}

// Share translation
async function shareTranslation() {
    const text = document.getElementById('outputText').value;
    if (!text) {
        showToast('No translation to share!', 'error');
        return;
    }

    if (navigator.share) {
        try {
            await navigator.share({
                title: 'Translation',
                text: text
            });
            showToast('Translation shared!', 'success');
        } catch (err) {
            if (err.name !== 'AbortError') {
                copyOutput();
            }
        }
    } else {
        copyOutput();
        showToast('Share not supported. Text copied instead!', 'success');
    }
}

// UI helper functions
function showLoading(show) {
    const loading = document.getElementById('loadingIndicator');
    const statusMsg = document.getElementById('statusMessage');
    
    if (show) {
        loading.style.display = 'flex';
        statusMsg.style.display = 'none';
    } else {
        loading.style.display = 'none';
        statusMsg.style.display = 'flex';
    }
}

function setStatus(message) {
    document.getElementById('statusMessage').innerHTML = `
        <i class="fas fa-info-circle"></i> ${message}
    `;
}

function showToast(message, type = 'success') {
    const toast = document.getElementById('toast');
    toast.textContent = message;
    toast.className = `toast ${type} show`;
    
    setTimeout(() => {
        toast.classList.remove('show');
    }, 3000);
}

// Keyboard shortcuts
document.addEventListener('keydown', (e) => {
    // Ctrl/Cmd + Enter to translate
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
        e.preventDefault();
        translateText();
    }
    
    // Ctrl/Cmd + K to clear
    if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
        e.preventDefault();
        clearSource();
        clearOutput();
    }
});

// Save translation count periodically
setInterval(() => {
    localStorage.setItem('translationCount', translationCount.toString());
}, 5000);

// Cleanup old audio files on load
fetch('/cleanup', { method: 'POST' }).catch(err => console.log('Cleanup error:', err));