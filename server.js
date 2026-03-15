const express = require('express');
const sqlite3 = require('sqlite3').verbose();
const cors = require('cors');
const path = require('path');

const app = express();

// Configuraciones necesarias
app.use(express.json());
app.use(cors());
app.use(express.static(__dirname)); // Esto permite que el servidor encuentre tus fotos y CSS

// ─── CONEXIÓN A LA BASE DE DATOS ───
// Esto crea un archivo llamado "bookcaty.db" automáticamente
const db = new sqlite3.Database('./bookcaty.db');

db.serialize(() => {
  db.run(`CREATE TABLE IF NOT EXISTS usuarios (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT UNIQUE,
    password TEXT
  )`);
});

// Crear tabla para la biblioteca personal
db.run(`CREATE TABLE IF NOT EXISTS libros_favoritos (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT,
    titulo TEXT,
    autor TEXT,
    portada TEXT,
    precio TEXT
)`);

// ─── RUTA PARA REGISTRAR ───
app.post('/register', (req, res) => {
  const { username, password } = req.body;
  const sql = `INSERT INTO usuarios (username, password) VALUES (?, ?)`;
  
  db.run(sql, [username, password], function(err) {
    if (err) {
      return res.status(400).json({ error: "Ese nombre ya existe en el reino." });
    }
    res.json({ message: "¡Usuario guardado en la base de datos!" });
  });
});

// ─── RUTA PARA LOGIN ───
app.post('/login', (req, res) => {
  const { username, password } = req.body;
  const sql = `SELECT * FROM usuarios WHERE username = ? AND password = ?`;

  db.get(sql, [username, password], (err, row) => {
    if (row) {
      res.json({ success: true });
    } else {
      res.json({ success: false, message: "Llave o explorador incorrectos" });
    }
  });
});

// Ruta para agregar un libro a favoritos
app.post('/agregar-favorito', (req, res) => {
    const { username, titulo, autor, portada, precio } = req.body;
    const sql = `INSERT INTO libros_favoritos (username, titulo, autor, portada, precio) VALUES (?, ?, ?, ?, ?)`;
    
    db.run(sql, [username, titulo, autor, portada, precio], (err) => {
        if (err) return res.status(500).json({ error: "No se pudo guardar el libro" });
        res.json({ message: "¡Libro guardado en tu biblioteca mágica!" });
    });
});

// ─── ENCENDER EL SERVIDOR ───
app.listen(3000, () => {
  console.log("🚀 ¡Portal de BookCaty encendido en http://localhost:3000!");
});