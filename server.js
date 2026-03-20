const express = require('express');
const cors = require('cors');
const path = require('path');
const fs = require('fs');
const initSqlJs = require('sql.js');

const app = express();
const PORT = 3000;

const dbDir = path.join(__dirname, 'db');
if (!fs.existsSync(dbDir)) fs.mkdirSync(dbDir);
const DB_PATH = path.join(dbDir, 'escola.db');

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

let db;

function saveDb() {
  const data = db.export();
  fs.writeFileSync(DB_PATH, Buffer.from(data));
}

function initDb() {
  db.run(`
    CREATE TABLE IF NOT EXISTS turmas (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      nome TEXT NOT NULL,
      professor TEXT NOT NULL,
      dia_semana TEXT NOT NULL,
      horario TEXT NOT NULL,
      ativo INTEGER DEFAULT 1,
      criado_em TEXT DEFAULT (datetime('now','localtime'))
    );
    CREATE TABLE IF NOT EXISTS alunos (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      turma_id INTEGER NOT NULL,
      nome TEXT NOT NULL,
      telefone TEXT NOT NULL,
      ativo INTEGER DEFAULT 1,
      criado_em TEXT DEFAULT (datetime('now','localtime'))
    );
    CREATE TABLE IF NOT EXISTS envios (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      aluno_id INTEGER NOT NULL,
      turma_id INTEGER NOT NULL,
      data_envio TEXT DEFAULT (datetime('now','localtime')),
      data_aula TEXT,
      status TEXT DEFAULT 'enviado'
    );
    CREATE TABLE IF NOT EXISTS configuracoes (
      chave TEXT PRIMARY KEY,
      valor TEXT
    );
  `);

  const modelo = db.exec("SELECT valor FROM configuracoes WHERE chave = 'modelo_mensagem'");
  if (!modelo.length || !modelo[0].values.length) {
    db.run("INSERT INTO configuracoes (chave, valor) VALUES ('modelo_mensagem', ?)", [
      'Olá, {nome}! 👋\nPassando para lembrar que você tem aula de {turma} amanhã, {dia}, às {hora}.\nProfessor(a): {professor}\nQualquer dúvida é só chamar. Até lá! 😊'
    ]);
    saveDb();
  }
}

function rows(result) {
  if (!result.length) return [];
  const cols = result[0].columns;
  return result[0].values.map(row => {
    const obj = {};
    cols.forEach((c, i) => obj[c] = row[i]);
    return obj;
  });
}

function queryAll(sql, params) {
  return rows(db.exec(sql, params));
}

function queryOne(sql, params) {
  const r = queryAll(sql, params);
  return r.length ? r[0] : null;
}

function run(sql, params) {
  db.run(sql, params);
  saveDb();
  return db.exec("SELECT last_insert_rowid() as id")[0].values[0][0];
}

app.get('/api/turmas', (req, res) => {
  const turmas = queryAll('SELECT * FROM turmas WHERE ativo = 1 ORDER BY dia_semana, horario');
  const alunos = queryAll('SELECT * FROM alunos WHERE ativo = 1');
  res.json(turmas.map(t => ({ ...t, alunos: alunos.filter(a => a.turma_id === t.id) })));
});

app.post('/api/turmas', (req, res) => {
  const { nome, professor, dia_semana, horario } = req.body;
  if (!nome || !dia_semana || !horario) return res.status(400).json({ erro: 'Campos obrigatórios faltando' });
  const id = run('INSERT INTO turmas (nome, professor, dia_semana, horario) VALUES (?, ?, ?, ?)', [nome, professor || '', dia_semana, horario]);
  res.json({ id, nome, professor, dia_semana, horario, alunos: [] });
});

app.put('/api/turmas/:id', (req, res) => {
  const { nome, professor, dia_semana, horario } = req.body;
  run('UPDATE turmas SET nome=?, professor=?, dia_semana=?, horario=? WHERE id=?', [nome, professor, dia_semana, horario, req.params.id]);
  res.json({ ok: true });
});

app.delete('/api/turmas/:id', (req, res) => {
  run('UPDATE turmas SET ativo = 0 WHERE id = ?', [req.params.id]);
  res.json({ ok: true });
});

app.post('/api/turmas/:turmaId/alunos', (req, res) => {
  const { nome, telefone } = req.body;
  if (!nome || !telefone) return res.status(400).json({ erro: 'Nome e telefone obrigatórios' });
  const tel = telefone.replace(/\D/g, '');
  const id = run('INSERT INTO alunos (turma_id, nome, telefone) VALUES (?, ?, ?)', [req.params.turmaId, nome, tel]);
  res.json({ id, nome, telefone: tel, turma_id: parseInt(req.params.turmaId) });
});

app.delete('/api/alunos/:id', (req, res) => {
  run('UPDATE alunos SET ativo = 0 WHERE id = ?', [req.params.id]);
  res.json({ ok: true });
});

app.post('/api/envios', (req, res) => {
  const { aluno_id, turma_id, data_aula } = req.body;
  const ja = queryOne('SELECT id FROM envios WHERE aluno_id = ? AND data_aula = ?', [aluno_id, data_aula]);
  if (ja) return res.json({ ok: true, duplicado: true });
  const id = run('INSERT INTO envios (aluno_id, turma_id, data_aula) VALUES (?, ?, ?)', [aluno_id, turma_id, data_aula]);
  res.json({ id, ok: true });
});

app.get('/api/envios', (req, res) => {
  const envios = queryAll(`
    SELECT e.*, a.nome as aluno_nome, a.telefone, t.nome as turma_nome, t.horario
    FROM envios e
    JOIN alunos a ON e.aluno_id = a.id
    JOIN turmas t ON e.turma_id = t.id
    ORDER BY e.data_envio DESC LIMIT 200
  `);
  res.json(envios);
});

app.get('/api/envios/hoje', (req, res) => {
  const amanha = new Date();
  amanha.setDate(amanha.getDate() + 1);
  const dataAmanha = amanha.toISOString().split('T')[0];
  const envios = queryAll('SELECT aluno_id FROM envios WHERE data_aula = ?', [dataAmanha]);
  res.json(envios.map(e => e.aluno_id));
});

app.get('/api/configuracoes', (req, res) => {
  const lista = queryAll('SELECT chave, valor FROM configuracoes');
  const cfg = {};
  lista.forEach(r => cfg[r.chave] = r.valor);
  res.json(cfg);
});

app.put('/api/configuracoes', (req, res) => {
  const { chave, valor } = req.body;
  run('INSERT OR REPLACE INTO configuracoes (chave, valor) VALUES (?, ?)', [chave, valor]);
  res.json({ ok: true });
});

app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

initSqlJs().then(SQL => {
  if (fs.existsSync(DB_PATH)) {
    db = new SQL.Database(fs.readFileSync(DB_PATH));
  } else {
    db = new SQL.Database();
  }
  initDb();

  app.listen(PORT, '0.0.0.0', () => {
    console.log('');
    console.log('✅ Servidor rodando! Acesse no navegador:');
    console.log('');
    console.log('   http://localhost:' + PORT);
    console.log('');
    console.log('📡 Para acessar de outros computadores da escola,');
    console.log('   descubra o IP com "ipconfig" e use:');
    console.log('   http://SEU_IP:' + PORT);
    console.log('');
    console.log('⚠️  Não feche esta janela enquanto estiver usando o sistema.');
    console.log('');
  });
}).catch(err => {
  console.error('Erro ao iniciar banco de dados:', err);
  process.exit(1);
});
