const express = require("express"); //loads express
const path = require("path"); //helps top find files in the project
const sqlite3 = require("sqlite3").verbose(); //loads sqlite

const app = express(); //creates the express application
const PORT = process.env.PORT || 3000; //This is where the browser connects to the server

app.use(express.urlencoded({ extended: true })); //this allows express to reas the html form data, if it didn't have this the req.body would be empty

app.use(express.static(path.join(__dirname, "public")));//This allows the browser to load css and images from the public folder

const db = new sqlite3.Database("database.db"); //This opens the database file and if it didn't exist then sqlite would create it

db.run(`
CREATE TABLE IF NOT EXISTS rewards (
    id INTEGER PRIMARY KEY AUTOINCREMENT, -- unique number
    student TEXT, -- the name of the student
    minutes INTEGER, -- This is the reward that the teacher gives to the students
    comment TEXT -- This is the comment that the teacher can leave for the parents to see
)
`);

// Home
app.get("/", (req, res) => {
    res.sendFile(path.join(__dirname, "views", "index.html"));
}); //This sends the index.html file to the browser when localhost:3000 is visited

// Teacher page
app.get("/teacher", (req, res) => {
    res.sendFile(path.join(__dirname, "views", "teacher.html"));
}); //This sends the teacher.html file to the browser when localhost:3000/teacher is visited

// Student page
app.get("/student", (req, res) => {

    const student = req.query.student;

    // First visit – show selection page
    if (!student) {
        return res.sendFile(path.join(__dirname, "views", "student.html"));
    }

    db.get(
        "SELECT SUM(minutes) AS total FROM rewards WHERE student = ?",
        [student],
        (err, row) => {

            const totalMinutes = row.total || 0;

            // Convert minutes to seconds
            const totalSeconds = totalMinutes * 60;

            // Convert back to minutes + seconds (for display)
            const mins = Math.floor(totalSeconds / 60);
            const secs = totalSeconds % 60;

            res.send(`
                <!DOCTYPE html>
                <html>
                <head>
                    <title>Student Page</title>
                    <link rel="stylesheet" href="/style.css">
                </head>

                <body class="student-page">

                <header>
                    <img src="/logo.png" alt="Logo" width="100">
                    <h1>Student Page</h1>
                </header>

                <div class="container">

                <p>${student}, you have ${mins}m ${secs}s.</p>

                <h2 id="timer">Time Remaining: ${mins}m ${secs}s</h2>

                <button onclick="startTimer()">Start Game</button>

                <br><br>

                <img id="gameImage" src="/game.jpg" width="500" style="display:none;">


                <br><br>
                <a href="/">Back Home</a>

                </div>

                <script>

                let timeLeft = ${totalSeconds};

                function startTimer() {
                    document.getElementById("gameImage").style.display = "block";

                    const display = document.getElementById("timer");

                    setInterval(() => {

                        if (timeLeft <= 0) {
                            display.innerHTML = "Time finished!";
                            return;
                        }

                        timeLeft--;

                        const minutes = Math.floor(timeLeft / 60);
                        const seconds = timeLeft % 60;

                        display.innerHTML = "Time Remaining: " + minutes + "m " + seconds + "s";

                    }, 1000);
                }

                </script>

                </body>
                </html>
`);
        }
    );
}); // When you first visit this page it just shows the student.html file but when a student is selected it gets the database to calculate the total time for that student and then shows it on the page

app.get("/parent", (req, res) => {

    const student = req.query.student;

    if (!student) {
        return res.sendFile(path.join(__dirname, "views", "parent.html"));
    }

    db.all(
        "SELECT minutes, comment FROM rewards WHERE student = ?",
        [student],
        (err, rows) => {

            let listHTML = "";
            let totalMinutes = 0;

            rows.forEach(row => {
                totalMinutes += row.minutes;
                listHTML += `<li>${row.minutes} minutes – ${row.comment}</li>`;
            });

            res.send(`
                <!DOCTYPE html>
                <html>
                <head>
                    <title>Parent Page</title>
                    <link rel="stylesheet" href="/style.css">
                </head>
                <body class="parent-page">

                <header>
                    <img src="/logo.png" alt="Logo" width="100">
                    <h1>Parent Page</h1>
                </header>

                <div class="container">

                    <h3>${student}'s Total Time: ${totalMinutes} minutes</h3>

                    <ul>
                        ${listHTML}
                    </ul>

                    <a href="/parent">Change Student</a><br><br>
                    <a href="/">Back Home</a>

                </div>

                </body>
                </html>
            `);
        }
    );
});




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



