const express = require("express"); //loads express
const path = require("path"); //helps top find files in the project
const sqlite3 = require("sqlite3").verbose(); //loads sqlite

const app = express(); //creates the express application
const PORT = process.env.PORT || 3000; //This is where the browser connects to the server

app.use(express.urlencoded({ extended: true })); //this allows express to reas the html form data, if it didn't have this the req.body would be empty

app.use(express.static(path.join(__dirname, "public")));//This allows the browser to load css and images from the public folder

app.use(express.json());


const db = new sqlite3.Database("database.db"); //This opens the database file and if it didn't exist then sqlite would create it

db.run(`
    CREATE TABLE IF NOT EXISTS rewards (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        student TEXT,
        minutes INTEGER,
        remainingSeconds INTEGER,
        subject TEXT,
        date TEXT,
        comment TEXT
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

    if (!student) {
        return res.sendFile(path.join(__dirname, "views", "student.html"));
    }

    db.get(
        "SELECT remainingSeconds AS total FROM rewards WHERE student = ? LIMIT 1",
        [student],

        (err, row) => {

            const totalSeconds = row ? row.total : 0;

            const mins = Math.floor(totalSeconds / 60);
            const secs = totalSeconds % 60;

            res.send(`
                <!DOCTYPE html>
                <html>
                <head>
                <link rel="stylesheet" href="/style.css">
                </head>

                <body class="student-page">

                <header>
                <img src="/logo.png">
                <h1>Student</h1>
                </header>

                <div class="container">

                <h2 id="timer">${mins}m ${secs}s</h2>

                <button onclick="startTimer()">Start</button>

                <br><br>

                <img id="gameImage" src="/game.jpg" width="1000" style="display:none;">

                <br><br>

                <div class="return-buttons">
                    <a href="/student" class="return">Change Student</a>
                    <a href="/" class="return">Back Home</a>
                </div>


                </div>

                <script>

                let timeLeft = ${totalSeconds};
                let timerRunning = false;

                function startTimer() {

                    if (timerRunning) return;   // prevents multiple timers
                    timerRunning = true;

                    document.getElementById("gameImage").style.display = "block";

                    setInterval(() => {

                        if(timeLeft <= 0) return;

                        timeLeft--;

                        fetch("/updatetime", {
                            method: "POST",
                            headers: {"Content-Type":"application/json"},
                            body: JSON.stringify({ student: "${student}", seconds: timeLeft })
                        });

                        const m = Math.floor(timeLeft / 60);
                        const s = timeLeft % 60;

                        document.getElementById("timer").innerHTML = m+"m "+s+"s";

                    },1000);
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

    // Get reward history
    db.all(
        "SELECT minutes, subject, date, comment FROM rewards WHERE student = ?"
,
        [student],
        (err, rows) => {

            let listHTML = "";
            let totalMinutes = 0;

            rows.forEach(row => {
                totalMinutes += row.minutes;
                listHTML += `
                    <div class="reward-box">
                        <strong>${row.minutes} minutes</strong><br>
                        Subject: ${row.subject}<br>
                        Date: ${row.date}<br>
                        ${row.comment}
                    </div>

                `;
            });

            // Get remaining time (only first row = live timer)
            db.get(
                "SELECT remainingSeconds FROM rewards WHERE student = ? LIMIT 1",
                [student],
                (err, row) => {

                    const remainingSeconds = row ? row.remainingSeconds : 0;

                    const remainingMinutes = Math.floor(remainingSeconds / 60);
                    const remainingSecs = remainingSeconds % 60;


                    res.send(`
                        <!DOCTYPE html>
                        <html>
                        <head>
                        <link rel="stylesheet" href="/style.css">
                        </head>

                        <body class="parent-page">

                        <header>
                            <img src="/logo.png">
                            <h1>Parent Page</h1>
                        </header>

                        <div class="container">

                        <h3>${student}</h3>

                        <p><strong>Total Time Awarded:</strong> ${totalMinutes} minutes</p>

                        <p><strong>Time Remaining:</strong> ${remainingMinutes}m ${remainingSecs}s</p>

                        <div class="reward-overview">
                            ${listHTML}
                        </div>

                        <div class="return-buttons">
                            <a href="/parent" class="return">Change Student</a>
                            <a href="/" class="return">Back Home</a>
                        </div>

                        </div>

                        </body>
                        </html>
                        `);
                }
            );
        }
    );
});





// Save reward
app.post("/addreward", (req, res) => {

    const student = req.body.student;
    const minutes = Number(req.body.minutes);
    const comment = req.body.comment;
    const subject = req.body.subject;
    const date = new Date().toLocaleDateString();

    const addedSeconds = minutes * 60;

    // Check if student already has a timer row
    db.get(
        "SELECT id, remainingSeconds FROM rewards WHERE student = ? LIMIT 1",
        [student],
        (err, row) => {

            if (!row) {
                // First reward for this student → create timer row
                db.run(
                    "INSERT INTO rewards (student, minutes, remainingSeconds, subject, date, comment) VALUES (?, ?, ?, ?, ?, ?)",
                    [student, minutes, addedSeconds, subject, date, comment]
                );
            } else {
                // Student already exists → add to existing timer
                const newTotal = row.remainingSeconds + addedSeconds;

                db.run(
                    "UPDATE rewards SET remainingSeconds = ? WHERE id = ?",
                    [newTotal, row.id]
                );

                // Still insert reward history
                db.run(
                    "INSERT INTO rewards (student, minutes, remainingSeconds, subject, date, comment) VALUES (?, ?, 0, ?, ?, ?)",
                    [student, minutes, subject, date, comment]
                );
            }

            res.redirect("/teacher");
        }
    );
}); //The teacher.html file sends the student, minutes and comment which is then stored in the database and then the teacher is sent back to the teacher page

app.post("/updatetime", (req, res) => {

    const student = req.body.student;
    const seconds = req.body.seconds;

    db.run(
        "UPDATE rewards SET remainingSeconds = ? WHERE id = (SELECT id FROM rewards WHERE student = ? LIMIT 1)",
        [seconds, student]
    );

    res.sendStatus(200);
});



app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
}); //This starts the server and listens for requests on the specified port, when the server is running it will log a message to the console with the URL to access it.



