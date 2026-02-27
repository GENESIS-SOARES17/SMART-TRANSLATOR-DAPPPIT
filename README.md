# ⚡ SmartTranslatorApp

Aplicativo web responsivo para tradução automática e geração de respostas inteligentes.

## 🚀 Funcionalidades

- **Monitoramento de Clipboard**: Detecta automaticamente textos copiados
- **Tradução Automática**: Traduz qualquer idioma para português brasileiro (DeepL)
- **Resposta Inteligente**: Gera respostas educadas usando IA (Llama 3.3 70B)
- **Correção Manual**: Campo para digitar e copiar texto com correção simulada

## 📋 Pré-requisitos

- Node.js 18+
- NPM ou Yarn

## 🛠️ Instalação

### 1. Instalar dependências do Frontend
```bash
npm install
```

### 2. Instalar dependências do Backend
```bash
cd backend
npm install
cd ..
```

### 3. Configurar variáveis de ambiente
O arquivo `backend/.env` já está configurado com as chaves de API.

## ▶️ Executando o Projeto

### Terminal 1 - Backend (porta 3001)
```bash
cd backend
npm start
```

### Terminal 2 - Frontend (porta 5173)
```bash
npm run dev
```

Ou use o comando combinado:
```bash
npm run start:all
```

## 🔧 Estrutura do Projeto

```
smart-translator-app/
├── index.html          # Página principal
├── style.css           # Estilos CSS
├── main.js             # Lógica do frontend
├── package.json        # Dependências do frontend
├── README.md           # Este arquivo
└── backend/
    ├── server.js       # Servidor Express
    ├── package.json    # Dependências do backend
    └── .env            # Chaves de API
```

## 🔌 APIs Utilizadas

- **DeepL API Free**: Tradução de alta qualidade
- **OpenRouter**: Acesso ao modelo Llama 3.3 70B Instruct

## 📝 Como Usar

1. Abra o aplicativo no navegador
2. Clique em "Ativar monitoramento"
3. Copie qualquer texto em outro aplicativo
4. A tradução e resposta aparecerão automaticamente
5. Use o campo manual para digitar suas próprias respostas

## ⚠️ Observações

- O monitoramento só funciona quando a aba está em foco
- Permissão de clipboard pode ser solicitada pelo navegador
- As chaves de API têm limites de uso (plano gratuito)

## 📄 Licença

MIT
