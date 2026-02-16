// const sqlite3 = require('sqlite3').verbose();
// const express = require('express');
// const path = require('path');
// const app = express();

// // connect to the database
// const db = new sqlite3.Database(path.join(__dirname, 'database.db'), sqlite3.OPEN_READWRITE, (err) => {
//     if (err) return console.error(err.message);
// });

// app.use(express.static(path.join(__dirname, 'public')));



// app.use(express.json());

// db.serialize(() => {
//     // //create students table
//     // db.run('CREATE TABLE students(id INTEGER PRIMARY KEY, name TEXT, seconds INTEGER)');

//     // //create comments table
//     // db.run('CREATE TABLE users(id INTEGER PRIMARY KEY, student_id INTEGER, subject TEXT, comment TEXT, date TEXT)');

//     // // insert students
//     // db.run(`INSERT INTO students(id, name, seconds) VALUES(1, 'Alex', 0)`,);
//     // db.run(`INSERT INTO students(id, name, seconds) VALUES(2, 'Jamie', 0)`,);
//     // db.run(`INSERT INTO students(id, name, seconds) VALUES(3, 'Zane', 0)`,);
// });

// app.get('/', (req, res) => {
//     res.sendFile(path.join(__dirname, 'views', 'index.html'));
// });

// app.get('/students', (req, res) => {
    
// });

// app.get('/parent', (req, res) => {
//     res.sendFile(path.join(__dirname, 'views', 'parent.html'));
// });

// app.get('/teacher', (req, res) => {
//     res.sendFile(path.join(__dirname, 'views', 'teacher.html'));
// });

// // insert data into table
// // sql = 'INSERT INTO users(firstname, lastname, username, password, email) VALUES(?, ?, ?, ?, ?)';
// // db.run(sql, 
// //     ["nike", "michalson", "mike_user", "test", "mike@gmail.com"], 
// //     (err) => {
// //         if (err) return console.error(err.message);
// //     }
// // );

// // update data in table
// // sql = 'UPDATE users SET firstname = ? WHERE id = ?';
// // db.run(sql,["Jake",1], (err) => {
// //     if (err) return console.error(err.message);
// // });

// // delete data from table
// // sql = 'DELETE FROM users WHERE id = ?';
// // db.run(sql,[1], (err) => {
// //     if (err) return console.error(err.message);
// // });



// // // query the database
// // sql = 'SELECT * FROM users';
// // db.all(sql, [], (err, rows) => {
// //     if (err) return console.error(err.message);
// //     rows.forEach((row) => {
// //         console.log(row);
// //     });
// // });


// // express

// // app.get("/products", (req, res) => {
// //     res.json([
// //         { id: 1, name: 'laptop', price: 1299 },
// //         { id: 2, name: 'mouse', price: 50 }
// //     ]);

// //     const requestedProduct = products.find((product) => product.id === id);
// //     res.json(requestedProduct);
// // });

// // app.get('/products/:id', (req, res) => {
// //     const id = Number(req.params.id);

// //     const products = [
// //         { id: 1, name: 'laptop', price: 1299 },
// //         { id: 2, name: 'mouse', price: 50 }
// //     ];

// //     const requestedProduct = products.find((product) => product.id === id);
// //     res.json(requestedProduct);
// // });

// // app.get('/message', (req, res) => {
// //     res.json({ message: 'This is a message from the server' });
// // });

const express = require("express"); //loads express
const path = require("path"); //helps top find files in the project
const sqlite3 = require("sqlite3").verbose(); //loads sqlite

const app = express(); //creates the express application
const PORT = process.env.PORT || 3000; //This is where the browser connects to the server

app.use(express.urlencoded({ extended: true })); //this allows express to reas the html form data, if it didn't have this the req.body would be empty
app.use(express.static(path.join(__dirname, "public")));//This allows the browser to load css and images from the public folder

const db = new sqlite3.Database("database.db"); //This opens the database file and if it didn't exist then sqlite would create it

// Create table
db.run(`
CREATE TABLE IF NOT EXISTS rewards (
    id INTEGER PRIMARY KEY AUTOINCREMENT, -- unique number
    student TEXT, -- the name of the student
    minutes INTEGER, -- This is the reward that the teacher gives to the students
    comment TEXT -- This is the comment that the teacher can leave for the parents to see
)
`); //This creates a table once, if it is then removed it would create a new empty table.

// Home
app.get("/", (req, res) => {
    res.sendFile(path.join(__dirname, "views", "index.html"));
}); //This sends the index.html file to the browser when localhost:3000 is visited

// Teacher page
app.get("/teacher", (req, res) => {
    res.sendFile(path.join(__dirname, "views", "teacher.html"));
}); //This sends the teacher.html file to the browser when localhost:3000/teacher is visited

// Student page (shows total minutes for chosen student)
app.get("/student", (req, res) => {

    const student = req.query.student;

    // If no student selected yet, just show the page
    if (!student) {
        return res.sendFile(path.join(__dirname, "views", "student.html"));
    }

    db.get(
        "SELECT SUM(minutes) AS total FROM rewards WHERE student = ?",
        [student],
        (err, row) => {

            const total = row.total || 0;

            res.send(`
                <header class="main-header student-header">
                    <h1>Student Page</h1>
                    <img src="/Logo.png" class="logo">
                </header>

                <p>${student}, you have ${total} minutes.</p>

                <a href="/student">Change Student</a><br>
                <a href="/">Back to Home</a>
            `);
        }
    );
}); // When you first visit this page it just shows the student.html file but when a student is selected it gets the database to calculate the total minutes for that student and then shows it on the page


// Save reward
app.post("/addreward", (req, res) => {

    const student = req.body.student;
    const minutes = req.body.minutes;
    const comment = req.body.comment;

    db.run(
        "INSERT INTO rewards (student, minutes, comment) VALUES (?, ?, ?)",
        [student, minutes, comment]
    );

    res.redirect("/teacher");
}); //The teacher.html file sends the student, minutes and comment which is then stored in the database and then the teacher is sent back to the teacher page

app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
}); //This starts the server and listens for requests on the specified port, when the server is running it will log a message to the console with the URL to access it.



