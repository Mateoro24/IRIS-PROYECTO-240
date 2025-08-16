// PROYECTO IRIS - Main Application Script

class IrisApp {
    constructor() {
        this.currentUser = null;
        this.currentRole = null;
        this.isVoiceEnabled = true;
        this.recognition = null;
        this.synthesis = window.speechSynthesis;
        this.sessionId = this.generateSessionId();
        this.chatHistory = [];
        
        this.init();
    }

    init() {
        this.setupEventListeners();
        this.loadDailyQuote();
        this.initializeVoice();
        this.showLandingScreen();
    }

    setupEventListeners() {
        // Navigation
        document.getElementById('agentAccess').addEventListener('click', () => this.accessAsAgent());
        document.getElementById('moderatorAccess').addEventListener('click', () => this.showLoginScreen());
        document.getElementById('backToLanding').addEventListener('click', () => this.showLandingScreen());
        document.getElementById('logout').addEventListener('click', () => this.logout());

        // Login
        document.getElementById('loginForm').addEventListener('submit', (e) => this.handleLogin(e));

        // Theme toggle
        document.getElementById('themeToggle').addEventListener('click', () => this.toggleTheme());
        document.getElementById('voiceToggle').addEventListener('click', () => this.toggleVoice());

        // Initialize professional assets
        this.initializeProfessionalAssets();

        // Chat functionality
        document.getElementById('sendMessage').addEventListener('click', () => this.sendMessage());
        document.getElementById('chatInput').addEventListener('keypress', (e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                this.sendMessage();
            }
        });
        document.getElementById('clearChat').addEventListener('click', () => this.clearChat());
        document.getElementById('voiceDictationChat').addEventListener('click', () => this.startVoiceDictation());
        document.getElementById('toggleMetrics').addEventListener('click', () => this.toggleMetricsPanel());
        document.getElementById('speakToggle').addEventListener('click', () => this.toggleVoice());
        
        // Quick action buttons
        document.addEventListener('click', (e) => {
            if (e.target.classList.contains('quick-action')) {
                const message = e.target.getAttribute('data-message');
                this.sendQuickMessage(message);
            }
        });
        
        // Export functionality
        document.getElementById('exportChatMd').addEventListener('click', () => this.exportChatHistory());
        document.getElementById('speakLastResponse').addEventListener('click', () => this.speakLastResponse());

        // Auto-resize chat input
        document.getElementById('chatInput').addEventListener('input', (e) => {
            e.target.style.height = 'auto';
            e.target.style.height = Math.min(e.target.scrollHeight, 120) + 'px';
        });
    }

    async loadDailyQuote() {
        try {
            const response = await fetch('/quote');
            const quote = await response.json();
            
            document.getElementById('dailyQuote').innerHTML = `
                <blockquote class="text-lg font-medium text-iris-blue italic mb-2">
                    "${quote.text}"
                </blockquote>
                <cite class="text-sm text-gray-400">— ${quote.author}</cite>
            `;
        } catch (error) {
            console.error('Error loading daily quote:', error);
            document.getElementById('dailyQuote').innerHTML = `
                <blockquote class="text-lg font-medium text-iris-blue italic">
                    "La excelencia es un arte ganado por entrenamiento y habituación."
                </blockquote>
                <cite class="text-sm text-gray-400">— Aristóteles</cite>
            `;
        }
    }

    initializeVoice() {
        if ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window) {
            const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
            this.recognition = new SpeechRecognition();
            this.recognition.lang = 'es-ES';
            this.recognition.continuous = false;
            this.recognition.interimResults = false;
            
            this.recognition.onresult = (event) => {
                const transcript = event.results[0][0].transcript;
                const textarea = document.getElementById('problemDescription');
                textarea.value = transcript;
                this.showToast('Transcripción completada', 'success');
            };
            
            this.recognition.onerror = (event) => {
                console.error('Speech recognition error:', event.error);
                this.showToast('Error en el reconocimiento de voz', 'error');
            };
        }
    }

    startVoiceDictation() {
        if (!this.recognition) {
            this.showToast('Reconocimiento de voz no disponible en este navegador', 'error');
            return;
        }

        const button = document.getElementById('voiceDictation');
        const icon = button.querySelector('i');
        
        if (button.classList.contains('recording')) {
            this.recognition.stop();
            button.classList.remove('recording');
            icon.className = 'fas fa-microphone text-white';
        } else {
            this.recognition.start();
            button.classList.add('recording');
            icon.className = 'fas fa-stop text-white';
            this.showToast('Escuchando... Habla ahora', 'info');
        }
    }

    speakResponse() {
        if (!this.synthesis || !this.isVoiceEnabled) {
            this.showToast('Text-to-Speech no disponible', 'error');
            return;
        }

        const content = document.getElementById('responseContent').textContent;
        if (!content) return;

        // Cancel any ongoing speech
        this.synthesis.cancel();

        const utterance = new SpeechSynthesisUtterance(content);
        utterance.lang = 'es-ES';
        utterance.rate = 0.9;
        utterance.pitch = 1;
        
        // Try to use a Spanish voice if available
        const voices = this.synthesis.getVoices();
        const spanishVoice = voices.find(voice => voice.lang.startsWith('es'));
        if (spanishVoice) {
            utterance.voice = spanishVoice;
        }

        this.synthesis.speak(utterance);
        this.showToast('Reproduciendo respuesta...', 'info');
    }

    toggleTheme() {
        const html = document.documentElement;
        const themeIcon = document.querySelector('#themeToggle i');
        
        if (html.classList.contains('dark')) {
            html.classList.remove('dark');
            html.classList.add('light');
            themeIcon.className = 'fas fa-sun text-yellow-400';
        } else {
            html.classList.remove('light');
            html.classList.add('dark');
            themeIcon.className = 'fas fa-moon text-yellow-400';
        }
    }

    toggleVoice() {
        this.isVoiceEnabled = !this.isVoiceEnabled;
        const voiceIcon = document.querySelector('#voiceToggle i');
        
        if (this.isVoiceEnabled) {
            voiceIcon.className = 'fas fa-volume-up text-iris-teal';
            this.showToast('Voz activada', 'success');
        } else {
            voiceIcon.className = 'fas fa-volume-mute text-gray-400';
            this.synthesis.cancel();
            this.showToast('Voz desactivada', 'info');
        }
    }

    showLandingScreen() {
        this.hideAllScreens();
        document.getElementById('landingScreen').classList.remove('hidden');
    }

    showLoginScreen() {
        this.hideAllScreens();
        document.getElementById('loginScreen').classList.remove('hidden');
    }

    showAppScreen() {
        this.hideAllScreens();
        document.getElementById('appScreen').classList.remove('hidden');
        document.getElementById('userRole').textContent = `Sesión como ${this.currentRole}`;
    }

    hideAllScreens() {
        document.getElementById('landingScreen').classList.add('hidden');
        document.getElementById('loginScreen').classList.add('hidden');
        document.getElementById('appScreen').classList.add('hidden');
        this.clearResults();
    }

    accessAsAgent() {
        this.currentRole = 'agente';
        this.currentUser = 'agente_anonimo';
        this.showAppScreen();
        this.showToast('Acceso como agente - Sesión privada', 'success');
    }

    async handleLogin(event) {
        event.preventDefault();
        
        const username = document.getElementById('username').value;
        const password = document.getElementById('password').value;
        const errorDiv = document.getElementById('loginError');
        
        try {
            const response = await fetch('/login', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ usuario: username, contraseña: password })
            });
            
            if (response.ok) {
                this.currentRole = 'moderador';
                this.currentUser = username;
                this.showAppScreen();
                this.showToast('Acceso como moderador autorizado', 'success');
                errorDiv.classList.add('hidden');
            } else {
                const error = await response.json();
                errorDiv.textContent = error.detail || 'Credenciales inválidas';
                errorDiv.classList.remove('hidden');
            }
        } catch (error) {
            console.error('Login error:', error);
            errorDiv.textContent = 'Error de conexión. Intenta de nuevo.';
            errorDiv.classList.remove('hidden');
        }
    }

    logout() {
        this.currentUser = null;
        this.currentRole = null;
        this.showLandingScreen();
        this.showToast('Sesión cerrada', 'info');
    }

    generateSessionId() {
        return 'chat_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
    }
    
    async sendMessage() {
        const input = document.getElementById('chatInput');
        const message = input.value.trim();
        
        if (!message) {
            this.showToast('Escribe un mensaje primero', 'warning');
            return;
        }
        
        // Add user message to chat
        this.addMessageToChat('user', message);
        
        // Clear input
        input.value = '';
        input.style.height = 'auto';
        
        // Collect metrics if panel is open
        const metrics = this.collectMetrics();
        
        // Show typing indicator
        this.showTypingIndicator();
        
        try {
            const response = await fetch('/chat', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    message: message,
                    session_id: this.sessionId,
                    rol: this.currentRole,
                    metricas: Object.keys(metrics).length > 0 ? metrics : null
                })
            });
            
            if (!response.ok) {
                throw new Error(`HTTP ${response.status}: ${response.statusText}`);
            }
            
            const result = await response.json();
            this.hideTypingIndicator();
            
            // Add AI response to chat
            this.addMessageToChat('assistant', result.response);
            
            // Show risk alert if needed
            if (result.riesgo_alto) {
                document.getElementById('riskAlert').classList.remove('hidden');
            }
            
            // Show chat actions
            document.getElementById('chatActions').classList.remove('hidden');
            
            // Auto-speak if voice is enabled
            if (this.isVoiceEnabled) {
                setTimeout(() => this.speakText(result.response), 500);
            }
            
        } catch (error) {
            console.error('Error sending message:', error);
            this.hideTypingIndicator();
            this.addMessageToChat('system', 'Lo siento, hubo un error. ¿Puedes intentar de nuevo?');
        }
    }

    showTypingIndicator() {
        document.getElementById('typingIndicator').classList.remove('hidden');
        this.scrollToBottom();
    }
    
    hideTypingIndicator() {
        document.getElementById('typingIndicator').classList.add('hidden');
    }

    // Legacy methods - can be removed in future cleanup
    showQuestions() { /* deprecated */ }
    showResults() { /* deprecated */ }
    displayClassification() { /* deprecated */ }
    showError() { /* deprecated */ }
    clearResults() { /* deprecated */ }

    sendQuickMessage(message) {
        document.getElementById('chatInput').value = message;
        this.sendMessage();
    }
    
    addMessageToChat(sender, message) {
        const chatMessages = document.getElementById('chatMessages');
        const messageDiv = document.createElement('div');
        
        if (sender === 'user') {
            messageDiv.className = 'flex items-start space-x-3 justify-end';
            messageDiv.innerHTML = `
                <div class="bg-iris-blue rounded-2xl rounded-tr-sm p-3 max-w-[80%]">
                    <p class="text-white text-sm leading-relaxed">${this.escapeHtml(message)}</p>
                </div>
                <div class="w-8 h-8 bg-gray-600 rounded-full flex items-center justify-center flex-shrink-0">
                    <i class="fas fa-user text-white text-sm"></i>
                </div>
            `;
        } else if (sender === 'assistant') {
            messageDiv.className = 'flex items-start space-x-3';
            messageDiv.innerHTML = `
                <div class="w-8 h-8 bg-gradient-to-r from-iris-blue to-iris-orange rounded-full flex items-center justify-center flex-shrink-0">
                    <i class="fas fa-robot text-white text-sm"></i>
                </div>
                <div class="bg-gray-700 rounded-2xl rounded-tl-sm p-3 max-w-[80%]">
                    <div class="text-gray-200 text-sm leading-relaxed">${this.formatMessage(message)}</div>
                </div>
            `;
        } else {
            messageDiv.className = 'text-center';
            messageDiv.innerHTML = `
                <div class="bg-yellow-500/20 border border-yellow-500/50 rounded-lg p-2 inline-block">
                    <p class="text-yellow-400 text-xs">${this.escapeHtml(message)}</p>
                </div>
            `;
        }
        
        chatMessages.appendChild(messageDiv);
        this.scrollToBottom();
        
        // Store in history
        this.chatHistory.push({ sender, message, timestamp: new Date().toISOString() });
    }
    
    clearChat() {
        // Clear visual chat
        const chatMessages = document.getElementById('chatMessages');
        chatMessages.innerHTML = `
            <div class="flex items-start space-x-3">
                <div class="w-8 h-8 bg-gradient-to-r from-iris-blue to-iris-orange rounded-full flex items-center justify-center flex-shrink-0">
                    <i class="fas fa-robot text-white text-sm"></i>
                </div>
                <div class="bg-gray-700 rounded-2xl rounded-tl-sm p-3 max-w-[80%]">
                    <p class="text-gray-200 text-sm leading-relaxed">
                        ¡Hola! Soy IRIS, tu coach personal especializado en call centers. Estoy aquí para ayudarte a mejorar tu rendimiento de manera real y práctica.
                        <br><br>
                        Cuéntame, ¿qué situación estás enfrentando en tu trabajo?
                    </p>
                </div>
            </div>
        `;
        
        // Clear backend session
        this.sessionId = this.generateSessionId();
        this.chatHistory = [];
        
        // Hide risk alert and actions
        document.getElementById('riskAlert').classList.add('hidden');
        document.getElementById('chatActions').classList.add('hidden');
        
        this.showToast('Nueva conversación iniciada', 'success');
    }

    startVoiceDictation() {
        if (!this.recognition) {
            this.showToast('Reconocimiento de voz no disponible en este navegador', 'error');
            return;
        }
        
        const button = document.getElementById('voiceDictationChat');
        const icon = button.querySelector('i');
        
        if (button.classList.contains('recording')) {
            this.recognition.stop();
            button.classList.remove('recording');
            icon.className = 'fas fa-microphone text-white text-sm';
        } else {
            this.recognition.onresult = (event) => {
                const transcript = event.results[0][0].transcript;
                document.getElementById('chatInput').value = transcript;
                this.showToast('Transcripción completada', 'success');
            };
            
            this.recognition.start();
            button.classList.add('recording');
            icon.className = 'fas fa-stop text-white text-sm';
            this.showToast('Escuchando... Habla ahora', 'info');
        }
    }

    collectMetrics() {
        const metrics = {};
        ['AHT', 'CSAT', 'FCR', 'TasaCierre', 'QA'].forEach(metric => {
            const value = document.getElementById(`metric${metric}Chat`)?.value;
            if (value) {
                metrics[metric.toLowerCase()] = parseFloat(value);
            }
        });
        return metrics;
    }
    
    toggleMetricsPanel() {
        const panel = document.getElementById('metricsPanel');
        const button = document.getElementById('toggleMetrics');
        const icon = button.querySelector('i');
        
        if (panel.classList.contains('hidden')) {
            panel.classList.remove('hidden');
            icon.className = 'fas fa-chart-bar mr-1';
            button.innerHTML = '<i class="fas fa-times mr-1"></i> Ocultar métricas';
        } else {
            panel.classList.add('hidden');
            icon.className = 'fas fa-chart-bar mr-1';
            button.innerHTML = '<i class="fas fa-chart-bar mr-1"></i> Agregar métricas de rendimiento';
        }
    }
    
    scrollToBottom() {
        const chatMessages = document.getElementById('chatMessages');
        chatMessages.scrollTop = chatMessages.scrollHeight;
    }
    
    escapeHtml(unsafe) {
        return unsafe
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;")
            .replace(/'/g, "&#039;");
    }
    
    formatMessage(message) {
        // Simple formatting for chat messages
        return message
            .replace(/\n/g, '<br>')
            .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
            .replace(/\*(.*?)\*/g, '<em>$1</em>');
    }
    
    exportChatHistory() {
        if (this.chatHistory.length === 0) {
            this.showToast('No hay conversación para exportar', 'warning');
            return;
        }
        
        let markdown = '# Conversación con IRIS Coach\n\n';
        markdown += `**Fecha:** ${new Date().toLocaleDateString()}\n`;
        markdown += `**Rol:** ${this.currentRole}\n\n`;
        markdown += '---\n\n';
        
        this.chatHistory.forEach(msg => {
            const sender = msg.sender === 'user' ? 'Tú' : 'IRIS';
            markdown += `**${sender}:** ${msg.message}\n\n`;
        });
        
        const blob = new Blob([markdown], { type: 'text/markdown' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `conversacion-iris-${new Date().toISOString().split('T')[0]}.md`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        
        this.showToast('Conversación exportada', 'success');
    }
    
    speakLastResponse() {
        const lastAIMessage = this.chatHistory.slice().reverse().find(msg => msg.sender === 'assistant');
        if (lastAIMessage) {
            this.speakText(lastAIMessage.message);
        } else {
            this.showToast('No hay respuesta para leer', 'warning');
        }
    }
    
    speakText(text) {
        if (!this.synthesis || !this.isVoiceEnabled) {
            this.showToast('Text-to-Speech no disponible', 'error');
            return;
        }
        
        this.synthesis.cancel();
        const utterance = new SpeechSynthesisUtterance(text);
        utterance.lang = 'es-ES';
        utterance.rate = 0.9;
        utterance.pitch = 1;
        
        const voices = this.synthesis.getVoices();
        const spanishVoice = voices.find(voice => voice.lang.startsWith('es'));
        if (spanishVoice) {
            utterance.voice = spanishVoice;
        }
        
        this.synthesis.speak(utterance);
        this.showToast('Reproduciendo mensaje...', 'info');
    }

    initializeProfessionalAssets() {
        // Preload professional illustrations
        const professionalAssets = [
            'https://illustrations.popsy.co/amber/leadership.svg',
            'https://illustrations.popsy.co/amber/team-collaboration.svg',
            'https://illustrations.popsy.co/amber/thinking.svg',
            'https://illustrations.popsy.co/amber/success.svg',
            'https://illustrations.popsy.co/amber/growth.svg'
        ];

        professionalAssets.forEach(src => {
            const img = new Image();
            img.src = src;
        });

        // Add dynamic asset loading with fallbacks
        this.loadAssetsWithFallback();
    }

    loadAssetsWithFallback() {
        const images = document.querySelectorAll('img[loading="lazy"]');
        images.forEach(img => {
            img.addEventListener('error', () => {
                // Fallback to a neutral elegant placeholder
                img.src = 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMjAwIiBoZWlnaHQ9IjIwMCIgdmlld0JveD0iMCAwIDIwMCAyMDAiIGZpbGw9Im5vbmUiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+CjxyZWN0IHdpZHRoPSIyMDAiIGhlaWdodD0iMjAwIiBmaWxsPSIjMUYyOTM3Ii8+CjxjaXJjbGUgY3g9IjEwMCIgY3k9IjEwMCIgcj0iNDAiIHN0cm9rZT0iIzJkNDI1MyIgc3Ryb2tlLXdpZHRoPSIyIiBmaWxsPSJub25lIi8+CjxwYXRoIGQ9Ik04MCA4MEM4MCA3MS4xNjMzIDg3LjE2MzMgNjQgOTYgNjRDMTA0LjgzNyA2NCAxMTIgNzEuMTYzMyAxMTIgODBDMTEyIDg4LjgzNjcgMTA0LjgzNyA5NiA5NiA5NkM4Ny4xNjMzIDk2IDgwIDg4LjgzNjcgODAgODBaIiBmaWxsPSIjMkQ0MjUzIi8+CjxwYXRoIGQ9Ik04OCAxMjhIMTA0VjE0NEg4OFYxMjhaIiBmaWxsPSIjMkQ0MjUzIi8+Cjwvc3ZnPgo=';
                img.alt = 'Imagen de coaching profesional';
            });
        });
    }

    showToast(message, type = 'info') {
        const toast = document.createElement('div');
        toast.className = `toast ${type}`;
        
        // Add icon based on type
        const icons = {
            success: 'fa-check-circle',
            error: 'fa-exclamation-circle',
            info: 'fa-info-circle',
            warning: 'fa-exclamation-triangle'
        };
        
        const icon = icons[type] || icons.info;
        toast.innerHTML = `<i class="fas ${icon} mr-2"></i>${message}`;
        
        document.body.appendChild(toast);
        
        setTimeout(() => {
            toast.remove();
        }, 3000);
    }
}

// Initialize app when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    new IrisApp();
});

// Handle speech synthesis voices loading
if ('speechSynthesis' in window) {
    speechSynthesis.onvoiceschanged = () => {
        // Voices are now loaded
        console.log('Speech synthesis voices loaded');
    };
}
