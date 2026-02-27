/**
 * SmartTranslatorApp - Backend Server
 * 
 * Este servidor fornece duas rotas principais:
 * - POST /api/translate: Traduz texto usando DeepL API
 * - POST /api/generate: Gera respostas usando OpenRouter (Llama)
 */

import express from 'express';
import cors from 'cors';
import axios from 'axios';
import dotenv from 'dotenv';

// Carrega variáveis de ambiente
dotenv.config();

// ===================================
// Configurações
// ===================================
const CONFIG = {
  PORT: process.env.PORT || 3001,
  
  // DeepL API
  DEEPL_API_KEY: process.env.DEEPL_API_KEY,
  DEEPL_API_URL: 'https://api-free.deepl.com/v2/translate',
  
  // OpenRouter API
  OPENROUTER_API_KEY: process.env.OPENROUTER_API_KEY,
  OPENROUTER_API_URL: 'https://openrouter.ai/api/v1/chat/completions',
  OPENROUTER_MODEL: 'meta-llama/llama-3.3-70b-instruct:free'
};

// Validação das chaves de API
if (!CONFIG.DEEPL_API_KEY) {
  console.error('❌ ERRO: DEEPL_API_KEY não configurada no arquivo .env');
  process.exit(1);
}

if (!CONFIG.OPENROUTER_API_KEY) {
  console.error('❌ ERRO: OPENROUTER_API_KEY não configurada no arquivo .env');
  process.exit(1);
}

// ===================================
// Inicialização do Express
// ===================================
const app = express();

// Middlewares
app.use(cors({
  origin: '*', // Permite todas as origens (ajuste em produção)
  methods: ['GET', 'POST'],
  allowedHeaders: ['Content-Type']
}));

app.use(express.json());

// Middleware de logging
app.use((req, res, next) => {
  const timestamp = new Date().toISOString();
  console.log(`[${timestamp}] ${req.method} ${req.path}`);
  next();
});

// ===================================
// Rotas
// ===================================

/**
 * Rota de saúde do servidor
 */
app.get('/health', (req, res) => {
  res.json({
    status: 'ok',
    message: 'SmartTranslatorApp Backend está funcionando!',
    timestamp: new Date().toISOString()
  });
});

/**
 * POST /api/translate
 * Traduz texto para português brasileiro usando DeepL
 * 
 * Body: { text: string }
 * Response: { translation: string, detectedLanguage: string }
 */
app.post('/api/translate', async (req, res) => {
  try {
    const { text } = req.body;
    
    // Validação
    if (!text || typeof text !== 'string') {
      return res.status(400).json({
        error: 'Texto não fornecido ou inválido',
        details: 'O campo "text" é obrigatório e deve ser uma string'
      });
    }
    
    if (text.trim().length === 0) {
      return res.status(400).json({
        error: 'Texto vazio',
        details: 'O texto não pode estar vazio'
      });
    }
    
    console.log(`📝 Traduzindo texto (${text.length} caracteres)...`);
    
    // Chamada à API DeepL
    const response = await axios.post(
      CONFIG.DEEPL_API_URL,
      new URLSearchParams({
        auth_key: CONFIG.DEEPL_API_KEY,
        text: text,
        target_lang: 'PT-BR' // Português brasileiro
      }),
      {
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded'
        },
        timeout: 30000 // 30 segundos
      }
    );
    
    // Extrai a tradução
    const translation = response.data.translations[0];
    
    console.log(`✅ Tradução concluída (idioma detectado: ${translation.detected_source_language})`);
    
    res.json({
      translation: translation.text,
      detectedLanguage: translation.detected_source_language
    });
    
  } catch (error) {
    console.error('❌ Erro na tradução:', error.message);
    
    // Tratamento de erros específicos
    if (error.response) {
      const status = error.response.status;
      
      if (status === 403) {
        return res.status(403).json({
          error: 'Chave de API DeepL inválida ou expirada'
        });
      }
      
      if (status === 456) {
        return res.status(456).json({
          error: 'Cota de tradução DeepL excedida'
        });
      }
      
      return res.status(status).json({
        error: 'Erro na API DeepL',
        details: error.response.data
      });
    }
    
    if (error.code === 'ECONNABORTED') {
      return res.status(504).json({
        error: 'Timeout na conexão com DeepL'
      });
    }
    
    res.status(500).json({
      error: 'Erro interno ao traduzir',
      details: error.message
    });
  }
});

/**
 * POST /api/generate
 * Gera uma resposta inteligente usando OpenRouter (Llama)
 * 
 * Body: { message: string }
 * Response: { response: string }
 */
app.post('/api/generate', async (req, res) => {
  try {
    const { message } = req.body;
    
    // Validação
    if (!message || typeof message !== 'string') {
      return res.status(400).json({
        error: 'Mensagem não fornecida ou inválida',
        details: 'O campo "message" é obrigatório e deve ser uma string'
      });
    }
    
    if (message.trim().length === 0) {
      return res.status(400).json({
        error: 'Mensagem vazia',
        details: 'A mensagem não pode estar vazia'
      });
    }
    
    console.log(`🤖 Gerando resposta para mensagem (${message.length} caracteres)...`);
    
    // Prompt do sistema para gerar respostas educadas
    const systemPrompt = `Você é um assistente prestativo que ajuda a criar respostas educadas e profissionais em português brasileiro.

Quando receber um texto (que pode ser uma mensagem, pergunta ou solicitação), você deve:
1. Analisar o contexto e a intenção do texto
2. Gerar uma resposta apropriada, educada e profissional
3. Manter um tom amigável mas formal
4. Ser conciso e direto ao ponto
5. Responder SEMPRE em português brasileiro

Se o texto for uma pergunta, responda de forma útil.
Se for uma solicitação, confirme o entendimento e ofereça ajuda.
Se for uma reclamação, seja empático e ofereça soluções.
Se for um elogio ou agradecimento, responda de forma cordial.`;

    // Chamada à API OpenRouter
    const response = await axios.post(
      CONFIG.OPENROUTER_API_URL,
      {
        model: CONFIG.OPENROUTER_MODEL,
        messages: [
          {
            role: 'system',
            content: systemPrompt
          },
          {
            role: 'user',
            content: `Por favor, gere uma resposta educada e apropriada para o seguinte texto:\n\n"${message}"`
          }
        ],
        max_tokens: 500,
        temperature: 0.7
      },
      {
        headers: {
          'Authorization': `Bearer ${CONFIG.OPENROUTER_API_KEY}`,
          'Content-Type': 'application/json',
          'HTTP-Referer': 'http://localhost:5173',
          'X-Title': 'SmartTranslatorApp'
        },
        timeout: 60000 // 60 segundos (IA pode demorar mais)
      }
    );
    
    // Extrai a resposta
    const aiResponse = response.data.choices[0].message.content;
    
    console.log(`✅ Resposta gerada com sucesso`);
    
    res.json({
      response: aiResponse
    });
    
  } catch (error) {
    console.error('❌ Erro ao gerar resposta:', error.message);
    
    // Tratamento de erros específicos
    if (error.response) {
      const status = error.response.status;
      
      if (status === 401) {
        return res.status(401).json({
          error: 'Chave de API OpenRouter inválida'
        });
      }
      
      if (status === 429) {
        return res.status(429).json({
          error: 'Limite de requisições OpenRouter excedido. Tente novamente em alguns minutos.'
        });
      }
      
      return res.status(status).json({
        error: 'Erro na API OpenRouter',
        details: error.response.data
      });
    }
    
    if (error.code === 'ECONNABORTED') {
      return res.status(504).json({
        error: 'Timeout na conexão com OpenRouter'
      });
    }
    
    res.status(500).json({
      error: 'Erro interno ao gerar resposta',
      details: error.message
    });
  }
});

// ===================================
// Tratamento de erros 404
// ===================================
app.use((req, res) => {
  res.status(404).json({
    error: 'Rota não encontrada',
    availableRoutes: [
      'GET /health',
      'POST /api/translate',
      'POST /api/generate'
    ]
  });
});

// ===================================
// Tratamento de erros globais
// ===================================
app.use((err, req, res, next) => {
  console.error('❌ Erro não tratado:', err);
  res.status(500).json({
    error: 'Erro interno do servidor',
    details: err.message
  });
});

// ===================================
// Inicialização do Servidor
// ===================================
app.listen(CONFIG.PORT, () => {
  console.log('');
  console.log('╔════════════════════════════════════════════════════════════╗');
  console.log('║                                                            ║');
  console.log('║   ⚡ SmartTranslatorApp Backend                            ║');
  console.log('║                                                            ║');
  console.log(`║   🚀 Servidor rodando em: http://localhost:${CONFIG.PORT}            ║`);
  console.log('║                                                            ║');
  console.log('║   📍 Rotas disponíveis:                                    ║');
  console.log('║      GET  /health        - Status do servidor              ║');
  console.log('║      POST /api/translate - Tradução via DeepL              ║');
  console.log('║      POST /api/generate  - Resposta via OpenRouter         ║');
  console.log('║                                                            ║');
  console.log('║   🔑 APIs configuradas:                                    ║');
  console.log('║      ✅ DeepL API                                          ║');
  console.log('║      ✅ OpenRouter API (Llama 3.3 70B)                     ║');
  console.log('║                                                            ║');
  console.log('╚════════════════════════════════════════════════════════════╝');
  console.log('');
});
