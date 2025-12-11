const express = require("express")
const Tasks = require("../models/task")
const auth = require("../middleware/auth")

const router = new express.Router() // Create a new router instance

// Method for creating a task and submitted it to the DB with an associated user owner ID
/* NOTE: Still getting 404 error when trying to post a new task via Postman even though DB
   insertion is still made... */
router.post("/tasks", auth, async (req, res) => {
    const task = new Tasks({
        ...req.body,
        owner: req.user._id
    })

    try {
        await task.save()
        res.status(201).send(task)
    } catch(e) {
        res.status(400).send(e)
    }
})

// Method for fetching all tasks for the authenticated user
/* NOTE: Still getting 404 error when trying to get all tasks via Postman even though DB
   query is successful... */
router.get("/tasks", auth, async (req, res) => {
    const match = {} // Initialize empty match object for filtering
    const sort = {} // Initialize empty sort object for sorting

    // Check for 'completed' query parameter to filter tasks by completion status
    if(req.query.completed){
        match.completed = req.query.completed === "true"
    }

    // Check for 'sortBy' query parameter to sort tasks by specified field and order
    if(req.query.sortBy){
        const parts = req.query.sortBy.split(":")
        sort[parts[0]] = parts[1] === "desc" ? -1 : 1
    }
    
    try {
        await req.user.populate({
            path: "tasks",
            match,
            options: {
                limit: parseInt(req.query.limit), // Limit number of tasks returned
                skip: parseInt(req.query.skip), // Skip a number of tasks for pagination
                sort
            }
        }).execPopulate() // Populate tasks virtual field for authenticated user
        res.send(req.user.tasks)
    } catch(e) {
        res.status(500).send()
    }

})

// Method for fetching a task by ID 
/* NOTE: Still getting 404 error when trying to get a task by ID via Postman even though DB
   query is successful... */
router.get("/tasks/:id", auth, async (req, res) => {
    const _id = req.params.id // Extract ID from request parameters

    try {
        const task = await Tasks.findOne({ _id, owner: req.user._id }) // Ensure task belongs to authenticated user

        // If no task found, send 404 response
        if(!task){
            return res.status(404).send()
        }

        res.send(task)
    } catch(e) {
        res.status(500).send()
    }
})

// Method for updating a task field (either description or status) 
/* NOTE: Still getting 404 error when trying to update a task via Postman even though DB
   update is successful... */
router.patch("/tasks/:id", auth, async (req, res) => {
    const updates = Object.keys(req.body) // Get fields to be updated from request body
    const allowedUpdates = ["description", "completed"] // Define allowable fields for update
    const isValidOperation = updates.every((update) => allowedUpdates.includes(update)) // Validate update fields

    // Check if a field from update request body is an allowable field to update using above helper functions
    if(!isValidOperation){
        res.status(400).send({ error: "Invalid updates!" })
    }

    try {
        const task = await Tasks.findOne({ _id: req.params.id, owner: req.user._id }) // Ensure task belongs to authenticated user

        // If no task found, send 404 response
        if(!task){
            return res.status(404).send()
        }

        updates.forEach((update) => task[update] = req.body[update]) // Apply updates to task
        await task.save() // Save updated task
        res.send(task)
    } catch(e) {
        res.status(400).send(e)
    }
})

// Method for deleting a specified task by ID from the DB
/* NOTE: Still getting 404 error when trying to delete a task via Postman even though DB
   deletion is successful... */ 
router.delete("/tasks/:id", auth, async (req, res) => {
    try {
        const task = await Tasks.findOneAndDelete({ _id: req.params.id, owner: req.user._id }) // Ensure task belongs to authenticated user
        
        // If no task found, send 404 response
        if(!task){
            res.status(404).send()
        }

        res.status(200).send(task)
    } catch(e) {
        res.status(500).send(e)
    }
})

// Export the router to be used in other parts of the application
module.exports = router