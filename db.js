const mysql = require('mysql2');
require('dotenv').config();

const connection = mysql.createConnection({
  host: process.env.DB_HOST,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME
});

let isMock = false;
let mockStudents = [
  { id: 1, name: 'John Doe', email: 'john@example.com', course: 'Computer Science' },
  { id: 2, name: 'Jane Smith', email: 'jane@example.com', course: 'Mathematics' }
];

connection.connect((err) => {
  if (err) {
    console.warn('\x1b[33m%s\x1b[0m', '⚠️  Database connection failed: ' + err.message);
    console.warn('\x1b[36m%s\x1b[0m', 'ℹ️  Switching to MOCK MODE for demo purposes.');
    isMock = true;
  } else {
    console.log('\x1b[32m%s\x1b[0m', '✅ Connected to MySQL Database');
  }
});

// Enhanced db object with robust fallback
const db = {
    query: (sql, params, callback) => {
        if (typeof params === 'function') {
            callback = params;
            params = [];
        }

        const executeMock = () => {
            console.log(`[Mock DB] Executing: ${sql.split('\n')[0]}...`);
            
            if (sql.includes('SELECT * FROM students WHERE id = ?')) {
                const student = mockStudents.find(s => s.id == params[0]);
                return callback(null, [student]);
            }
            if (sql.includes('SELECT * FROM students')) {
                return callback(null, mockStudents);
            }
            if (sql.includes('INSERT INTO students')) {
                const newStudent = { id: mockStudents.length + 1, name: params[0], email: params[1], course: params[2] };
                mockStudents.push(newStudent);
                return callback(null, { insertId: newStudent.id });
            }
            if (sql.includes('UPDATE students')) {
                const index = mockStudents.findIndex(s => s.id == params[3]);
                if (index !== -1) {
                    mockStudents[index] = { ...mockStudents[index], name: params[0], email: params[1], course: params[2] };
                }
                return callback(null, { affectedRows: 1 });
            }
            if (sql.includes('DELETE FROM students')) {
                mockStudents = mockStudents.filter(s => s.id != params[0]);
                return callback(null, { affectedRows: 1 });
            }
            if (sql.includes('CREATE TABLE')) {
                return callback(null);
            }
            
            callback(new Error('Mock query not implemented: ' + sql));
        };

        if (isMock) {
            return executeMock();
        }

        // Try real connection, if it fails, switch to mock
        try {
            connection.query(sql, params, (err, results) => {
                if (err && (err.code === 'ECONNREFUSED' || err.code === 'PROTOCOL_CONNECTION_LOST' || err.fatal)) {
                    if (!isMock) {
                        console.warn('\x1b[33m%s\x1b[0m', '⚠️  Query failed due to connection issue. Switching to MOCK MODE.');
                        isMock = true;
                    }
                    return executeMock();
                }
                callback(err, results);
            });
        } catch (e) {
            isMock = true;
            executeMock();
        }
    }
};

module.exports = db;
