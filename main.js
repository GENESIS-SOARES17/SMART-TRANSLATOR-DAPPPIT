/**
 * SmartTranslatorApp - Script Principal
 * 
 * Este script gerencia:
 * - Monitoramento da área de transferência
 * - Tradução automática via DeepL
 * - Geração de respostas inteligentes via OpenRouter
 * - Interface do usuário e interações
 */

// ===================================
// Configurações
// ===================================
const CONFIG = {
  // URL do backend
  API_BASE_URL: 'http://localhost:3001',
  
  // Intervalo de verificação do clipboard (ms)
  CLIPBOARD_CHECK_INTERVAL: 2000,
  
  // Endpoints da API
  ENDPOINTS: {
    TRANSLATE: '/api/translate',
    GENERATE: '/api/generate'
  }
};

// ===================================
// Estado da Aplicação
// ===================================
const state = {
  isMonitoring: false,
  monitoringInterval: null,
  lastClipboardText: '',
  isProcessing: false,
  isVisible: true
};

// ===================================
// Elementos do DOM
// ===================================
const elements = {
  // Botões
  toggleVisibility: document.getElementById('toggleVisibility'),
  toggleText: document.getElementById('toggleText'),
  clearAll: document.getElementById('clearAll'),
  toggleMonitoring: document.getElementById('toggleMonitoring'),
  monitoringBtnText: document.getElementById('monitoringBtnText'),
  copyWithCorrection: document.getElementById('copyWithCorrection'),
  
  // Status
  statusDot: document.getElementById('statusDot'),
  statusText: document.getElementById('statusText'),
  
  // Textareas
  translationOutput: document.getElementById('translationOutput'),
  aiResponseOutput: document.getElementById('aiResponseOutput'),
  manualInput: document.getElementById('manualInput'),
  
  // Mensagens de status
  translationStatus: document.getElementById('translationStatus'),
  aiStatus: document.getElementById('aiStatus'),
  copyStatus: document.getElementById('copyStatus'),
  
  // Container principal
  mainContainer: document.getElementById('mainContainer')
};

// ===================================
// Funções de Utilidade
// ===================================

/**
 * Exibe uma mensagem de status em um elemento
 * @param {HTMLElement} element - Elemento de status
 * @param {string} message - Mensagem a exibir
 * @param {string} type - Tipo: 'loading', 'success', 'error'
 */
function showStatus(element, message, type = 'loading') {
  element.className = `status-message ${type}`;
  
  if (type === 'loading') {
    element.innerHTML = `<span class="spinner"></span>${message}`;
  } else {
    const icon = type === 'success' ? '✅' : '❌';
    element.innerHTML = `${icon} ${message}`;
  }
  
  // Limpa mensagens de sucesso após 3 segundos
  if (type === 'success') {
    setTimeout(() => {
      element.innerHTML = '';
      element.className = 'status-message';
    }, 3000);
  }
}

/**
 * Limpa uma mensagem de status
 * @param {HTMLElement} element - Elemento de status
 */
function clearStatus(element) {
  element.innerHTML = '';
  element.className = 'status-message';
}

/**
 * Aplica correção simulada ao texto
 * Remove espaços extras, capitaliza, inverte e adiciona [EN]
 * @param {string} text - Texto original
 * @returns {string} - Texto corrigido
 */
function applySimulatedCorrection(text) {
  if (!text.trim()) return '';
  
  // Remove espaços extras
  let corrected = text.replace(/\s+/g, ' ').trim();
  
  // Capitaliza a primeira letra de cada frase
  corrected = corrected.replace(/(^|\. )(\w)/g, (match, p1, p2) => p1 + p2.toUpperCase());
  
  // Inverte a string
  corrected = corrected.split('').reverse().join('');
  
  // Adiciona marcador [EN]
  corrected = `[EN] ${corrected}`;
  
  return corrected;
}

// ===================================
// Funções de API
// ===================================

/**
 * Traduz texto usando a API DeepL via backend
 * @param {string} text - Texto a traduzir
 * @returns {Promise<string>} - Texto traduzido
 */
async function translateText(text) {
  try {
    const response = await fetch(`${CONFIG.API_BASE_URL}${CONFIG.ENDPOINTS.TRANSLATE}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ text })
    });
    
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Erro na tradução');
    }
    
    const data = await response.json();
    return data.translation;
  } catch (error) {
    console.error('Erro ao traduzir:', error);
    throw error;
  }
}

/**
 * Gera resposta inteligente usando OpenRouter via backend
 * @param {string} message - Mensagem para gerar resposta
 * @returns {Promise<string>} - Resposta gerada
 */
async function generateResponse(message) {
  try {
    const response = await fetch(`${CONFIG.API_BASE_URL}${CONFIG.ENDPOINTS.GENERATE}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ message })
    });
    
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Erro ao gerar resposta');
    }
    
    const data = await response.json();
    return data.response;
  } catch (error) {
    console.error('Erro ao gerar resposta:', error);
    throw error;
  }
}

// ===================================
// Funções de Clipboard
// ===================================

/**
 * Lê o texto da área de transferência
 * @returns {Promise<string|null>} - Texto do clipboard ou null
 */
async function readClipboard() {
  try {
    // Verifica se a API está disponível
    if (!navigator.clipboard || !navigator.clipboard.readText) {
      throw new Error('API de clipboard não disponível');
    }
    
    // Só tenta ler se a aba estiver em foco
    if (!document.hasFocus()) {
      return null;
    }
    
    const text = await navigator.clipboard.readText();
    return text;
  } catch (error) {
    // Erros de permissão são comuns, não logamos
    if (error.name !== 'NotAllowedError') {
      console.error('Erro ao ler clipboard:', error);
    }
    return null;
  }
}

/**
 * Escreve texto na área de transferência
 * @param {string} text - Texto a copiar
 * @returns {Promise<boolean>} - Sucesso da operação
 */
async function writeClipboard(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch (error) {
    console.error('Erro ao escrever no clipboard:', error);
    return false;
  }
}

/**
 * Processa novo texto do clipboard
 * @param {string} text - Texto a processar
 */
async function processClipboardText(text) {
  if (state.isProcessing || !text || text === state.lastClipboardText) {
    return;
  }
  
  state.isProcessing = true;
  state.lastClipboardText = text;
  
  try {
    // Etapa 1: Tradução
    showStatus(elements.translationStatus, 'Traduzindo...', 'loading');
    elements.translationOutput.value = '';
    
    const translation = await translateText(text);
    elements.translationOutput.value = translation;
    showStatus(elements.translationStatus, 'Tradução concluída!', 'success');
    
    // Etapa 2: Geração de resposta
    showStatus(elements.aiStatus, 'Gerando resposta inteligente...', 'loading');
    elements.aiResponseOutput.value = '';
    
    const aiResponse = await generateResponse(translation);
    elements.aiResponseOutput.value = aiResponse;
    showStatus(elements.aiStatus, 'Resposta gerada!', 'success');
    
  } catch (error) {
    if (elements.translationOutput.value === '') {
      showStatus(elements.translationStatus, `Erro: ${error.message}`, 'error');
    } else {
      showStatus(elements.aiStatus, `Erro: ${error.message}`, 'error');
    }
  } finally {
    state.isProcessing = false;
  }
}

// ===================================
// Funções de Monitoramento
// ===================================

/**
 * Inicia o monitoramento do clipboard
 */
function startMonitoring() {
  if (state.isMonitoring) return;
  
  state.isMonitoring = true;
  state.lastClipboardText = ''; // Reset para capturar o próximo texto
  
  // Atualiza UI
  elements.statusDot.className = 'status-dot active';
  elements.statusText.textContent = 'Monitoramento ativo';
  elements.monitoringBtnText.textContent = 'Pausar monitoramento';
  elements.toggleMonitoring.querySelector('.btn-icon').textContent = '⏸️';
  
  // Inicia intervalo de verificação
  state.monitoringInterval = setInterval(async () => {
    const clipboardText = await readClipboard();
    if (clipboardText) {
      await processClipboardText(clipboardText);
    }
  }, CONFIG.CLIPBOARD_CHECK_INTERVAL);
  
  console.log('Monitoramento iniciado');
}

/**
 * Para o monitoramento do clipboard
 */
function stopMonitoring() {
  if (!state.isMonitoring) return;
  
  state.isMonitoring = false;
  
  // Limpa intervalo
  if (state.monitoringInterval) {
    clearInterval(state.monitoringInterval);
    state.monitoringInterval = null;
  }
  
  // Atualiza UI
  elements.statusDot.className = 'status-dot inactive';
  elements.statusText.textContent = 'Monitoramento inativo';
  elements.monitoringBtnText.textContent = 'Ativar monitoramento';
  elements.toggleMonitoring.querySelector('.btn-icon').textContent = '▶️';
  
  console.log('Monitoramento parado');
}

/**
 * Alterna o estado do monitoramento
 */
function toggleMonitoring() {
  if (state.isMonitoring) {
    stopMonitoring();
  } else {
    startMonitoring();
  }
}

// ===================================
// Event Handlers
// ===================================

/**
 * Handler para alternar visibilidade
 */
function handleToggleVisibility() {
  state.isVisible = !state.isVisible;
  
  if (state.isVisible) {
    elements.mainContainer.classList.remove('hidden');
    elements.toggleText.textContent = 'Ocultar';
    elements.toggleVisibility.querySelector('.btn-icon').textContent = '👁️';
  } else {
    elements.mainContainer.classList.add('hidden');
    elements.toggleText.textContent = 'Mostrar';
    elements.toggleVisibility.querySelector('.btn-icon').textContent = '👁️‍🗨️';
  }
}

/**
 * Handler para limpar todos os campos
 */
function handleClearAll() {
  elements.translationOutput.value = '';
  elements.aiResponseOutput.value = '';
  elements.manualInput.value = '';
  
  clearStatus(elements.translationStatus);
  clearStatus(elements.aiStatus);
  clearStatus(elements.copyStatus);
  
  state.lastClipboardText = '';
  
  console.log('Todos os campos limpos');
}

/**
 * Handler para copiar com correção
 */
async function handleCopyWithCorrection() {
  const originalText = elements.manualInput.value;
  
  if (!originalText.trim()) {
    showStatus(elements.copyStatus, 'Digite algo para corrigir e copiar', 'error');
    return;
  }
  
  const correctedText = applySimulatedCorrection(originalText);
  const success = await writeClipboard(correctedText);
  
  if (success) {
    showStatus(elements.copyStatus, 'Texto corrigido e copiado!', 'success');
    console.log('Texto corrigido:', correctedText);
  } else {
    showStatus(elements.copyStatus, 'Erro ao copiar para a área de transferência', 'error');
  }
}

// ===================================
// Inicialização
// ===================================

/**
 * Inicializa a aplicação
 */
function init() {
  // Registra event listeners
  elements.toggleVisibility.addEventListener('click', handleToggleVisibility);
  elements.clearAll.addEventListener('click', handleClearAll);
  elements.toggleMonitoring.addEventListener('click', toggleMonitoring);
  elements.copyWithCorrection.addEventListener('click', handleCopyWithCorrection);
  
  // Listener para quando a aba perde/ganha foco
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && state.isMonitoring) {
      console.log('Aba em segundo plano - monitoramento pausado temporariamente');
    } else if (!document.hidden && state.isMonitoring) {
      console.log('Aba em foco - monitoramento retomado');
    }
  });
  
  // Verifica suporte ao clipboard
  if (!navigator.clipboard) {
    showStatus(elements.translationStatus, 'Seu navegador não suporta a API de clipboard', 'error');
  }
  
  console.log('SmartTranslatorApp inicializado!');
  console.log('Backend esperado em:', CONFIG.API_BASE_URL);
}

// Inicia quando o DOM estiver pronto
document.addEventListener('DOMContentLoaded', init);

// Também inicia se o DOM já estiver carregado
if (document.readyState === 'complete' || document.readyState === 'interactive') {
  init();
}
