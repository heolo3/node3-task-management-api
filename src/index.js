const express = require("express")
require("./db/mongoose")
const User = require("./models/user")
const Tasks = require("./models/task")
const userRouter = require("./routers/user")
const taskRouter = require("./routers/task")

const app = express() // Create Express application instance
const port = process.env.PORT || 3000 // Use PORT from enviroment variable, or default to 3000

// // Custom middleware to set site to 503 status for maintenance
// app.use((req, res, next) => {
//     res.status(503).send("Site is currently down. Check back soon!")
// })

app.use(express.json()) // Set-up Express to auto parse incoming request body content
app.use(userRouter) // Connect userRouter 
app.use(taskRouter) // Connect taskRouter

// Set Express application to listen, provide console feedback of success and port number for dev
app.listen(port, () => {
    console.log("server is up on port " + port)
})


