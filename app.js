const express = require('express');
const bodyParser = require('body-parser');
const path = require('path');
const db = require('./db');
require('dotenv').config();

const app = express();

app.set('view engine', 'ejs');
app.use(bodyParser.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, 'public')));

// CREATE TABLE IF NOT EXISTS
const createTableQuery = `
CREATE TABLE IF NOT EXISTS students (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100),
  email VARCHAR(100),
  course VARCHAR(100)
)
`;

// Initialize Table
db.query(createTableQuery, (err) => {
  if (err) {
    console.log('Error creating table:', err);
  } else {
    console.log('Students table ready');
  }
});

// HOME PAGE
app.get('/', (req, res) => {
  db.query('SELECT * FROM students', (err, results) => {
    if (err) {
      console.error(err);
      return res.status(500).send('Database error');
    }
    res.render('index', { students: results });
  });
});

// ADD PAGE
app.get('/add', (req, res) => {
  res.render('add');
});

// ADD STUDENT
app.post('/add', (req, res) => {
  const { name, email, course } = req.body;
  const sql = 'INSERT INTO students (name, email, course) VALUES (?, ?, ?)';

  db.query(sql, [name, email, course], (err) => {
    if (err) {
      console.error(err);
      return res.status(500).send('Error adding student');
    }
    res.redirect('/');
  });
});

// EDIT PAGE
app.get('/edit/:id', (req, res) => {
  const sql = 'SELECT * FROM students WHERE id = ?';

  db.query(sql, [req.params.id], (err, results) => {
    if (err) {
      console.error(err);
      return res.status(500).send('Error fetching student');
    }
    res.render('edit', { student: results[0] });
  });
});

// UPDATE STUDENT
app.post('/edit/:id', (req, res) => {
  const { name, email, course } = req.body;
  const sql = 'UPDATE students SET name=?, email=?, course=? WHERE id=?';

  db.query(sql, [name, email, course, req.params.id], (err) => {
    if (err) {
      console.error(err);
      return res.status(500).send('Error updating student');
    }
    res.redirect('/');
  });
});

// DELETE STUDENT
app.get('/delete/:id', (req, res) => {
  const sql = 'DELETE FROM students WHERE id = ?';

  db.query(sql, [req.params.id], (err) => {
    if (err) {
      console.error(err);
      return res.status(500).send('Error deleting student');
    }
    res.redirect('/');
  });
});

// START SERVER
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
