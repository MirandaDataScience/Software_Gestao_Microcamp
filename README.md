# 📚 Disparador de Lembretes — Coordenação Pedagógica

Sistema web para envio de lembretes de aula via WhatsApp. Roda localmente na escola, sem custo de API.

---

## ⚙️ Instalação

### Pré-requisitos
- Node.js instalado (versão 18 ou superior)
  - Windows: baixe em https://nodejs.org → clique em "LTS" → instale normalmente
  - Linux: `sudo apt install nodejs npm`

---

### 🪟 Windows — Passo a passo

1. **Baixe ou copie esta pasta** para o computador servidor (ex: `C:\escola-whatsapp`)

2. **Abra o PowerShell ou Prompt de Comando** dentro da pasta:
   - Clique com botão direito dentro da pasta → "Abrir no Terminal"

3. **Instale as dependências:**
   ```
   npm install
   ```

4. **Inicie o servidor:**
   ```
   npm start
   ```

5. O terminal vai mostrar:
   ```
   ✅ Servidor rodando em http://localhost:3000
   📡 Acesso pela rede local: http://SEU_IP_LOCAL:3000
   ```

6. **Abra no navegador:** `http://localhost:3000`

---

### 🐧 Linux — Passo a passo

```bash
# Entrar na pasta do projeto
cd escola-whatsapp

# Instalar dependências
npm install

# Iniciar o servidor
npm start
```

---

## 🌐 Acesso pela rede da escola

Para que outros computadores e celulares acessem o sistema via Wi-Fi da escola:

1. **Descubra o IP local do computador servidor:**
   - Windows: abra o Prompt e digite `ipconfig` → veja "Endereço IPv4" (ex: 192.168.1.100)
   - Linux: `hostname -I`

2. **Em qualquer dispositivo na mesma rede**, abra o navegador e acesse:
   ```
   http://192.168.1.100:3000
   ```
   (substitua pelo IP real do seu servidor)

---

## 🔄 Iniciar automaticamente com o Windows

Para que o servidor inicie sozinho quando o computador ligar:

1. Crie um arquivo `iniciar.bat` na pasta do projeto com o conteúdo:
   ```bat
   @echo off
   cd /d C:\escola-whatsapp
   node server.js
   ```

2. Pressione `Win + R`, digite `shell:startup` e pressione Enter

3. Coloque um atalho para o `iniciar.bat` nessa pasta de inicialização

---

## 💾 Onde ficam os dados?

O banco de dados fica em: `db/escola.db`

É um arquivo único SQLite. Para fazer backup, basta copiar esse arquivo.

---

## 📁 Estrutura de arquivos

```
escola-whatsapp/
├── server.js          ← Servidor principal
├── package.json       ← Configuração do projeto
├── db/
│   └── escola.db      ← Banco de dados (criado automaticamente)
└── public/
    └── index.html     ← Interface web
```

---

## ❓ Dúvidas comuns

**O servidor fecha quando fecho o terminal?**
Sim. Para manter rodando em background no Windows, use o PM2:
```
npm install -g pm2
pm2 start server.js --name escola
pm2 startup
pm2 save
```

**Como fazer backup dos dados?**
Copie o arquivo `db/escola.db` para um pendrive ou pasta na nuvem.

**Precisa de internet?**
Não, para o sistema funcionar. Só precisa de internet quando for abrir o WhatsApp Web para enviar as mensagens.
