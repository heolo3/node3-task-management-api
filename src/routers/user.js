const express = require("express")
const User = require("../models/user")
const auth = require("../middleware/auth")
const multer = require("multer")
const sharp = require("sharp")
const { sendWelcomeEmail, sendCancelationEmail } = require("../emails/account")

const router = new express.Router() // Create a new router instance

const storage = multer.memoryStorage() // Configure multer to store files in memory as Buffer

// Set up multer for handling avatar image uploads
const upload = multer({
    storage: storage, // Use memory storage to keep files in memory
    limits: {
        fileSize: 1000000 // Limit file size to 1MB
    },
    fileFilter(req, file, cb) {
        // Accept only image files with specified extensions
        if(!file.originalname.match(/\.(jpg|jpeg|png)$/)) {
            return cb(new Error("Please upload an image file (JPG, JPEG, PNG)"))
        }

        cb(undefined, true) // Accept the file if it matches criteria
    }, 
})

// Method for uploading user avatar image
router.post("/users/me/avatar", auth, upload.single("avatar"), async (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).send({ error: 'No file uploaded.' });
        }

        // Process the uploaded image using sharp
        const buffer = await sharp(req.file.buffer)
            .resize({ width: 250, height: 250 }) // Resize image to 250x250 pixels
            .png() // Convert image to PNG format
            .toBuffer() // Get the processed image as a Buffer

        req.user.avatar = buffer
        await req.user.save()
        res.send()
    } catch(error) {
        res.status(400).send({ error: error.message })
    }
})

// Method for deleting user avatar image
router.delete("/users/me/avatar", auth, async (req, res) => {
    req.user.avatar = undefined
    await req.user.save()
    res.send()
}, (error, req, res, next) => {
    res.status(400).send({ error: error.message })
})


// Method for fetching user avatar image by user ID
router.get("users/:id/avatar", async (req, res) => {
    try {
        const user = await User.findById(req.params.id)

        if(!user || !user.avatar){
            throw new Error()
        }
        res.set("Content-Type", "image/png")
        res.send(user.avatar)
    } catch(e) {
        res.status(404).send()
    }
})

// Method for creating a new user
router.post("/users", async (req, res) => {
    const user = new User(req.body)
    
    try {
        await user.save() 
        sendWelcomeEmail(user.email, user.name) // Send welcome email upon successful user creation
        const token = await user.generateAuthToken() // Generate auth token upon user creation
        res.status(201).send({  user, token }) // Send back public profile and token
    } catch(e) {
        res.status(400).send(e)
    }

})

// Method for handling user login 
router.post("/users/login", async (req, res) => {
    try {
        const user = await User.findByCredentials(req.body.email, req.body.password) // Find user by credentials
        const token = await user.generateAuthToken() // Generate auth token upon successful login

        res.send({ user, token }) // Send back public profile and token
    } catch(e) {
        res.status(400).send()
    }
})

// Method for handling user logout, requires authentication
router.post("/users/logout", auth, (req, res) => {
    try {
        req.user.tokens = req.user.tokens.filter((token) => {
            return token.token !== req.token // Remove the token used for this session
        })
        req.user.save() // Save updated user without the logged-out token
        
        res.status(200).send()
    } catch(e) {
        res.status(500).send()
    }  
})

// Method for handling user logout from all sessions, requires authentication
router.post("/users/logoutAll", auth, (req, res) => {
    try {
        req.user.tokens = [] // Clear all tokens to log out from all sessions
        req.user.save() // Save updated user without any tokens
        res.status(200).send()
    } catch(e) {
        res.status(500).send()
    }
})

// Method for fetching the authenticated user's own profile using auth middleware
router.get("/users/me", auth, async (req, res) => {
    res.send(req.user) // Send authenticated user's data
})

// Method for updating a user entry in DB by user ID, with desired field update 
router.patch("/users/me", auth, (req, res) => {
    const updates = Object.keys(req.body) // Extract fields to be updated from request body
    const allowedUpdates = ["name", "email", "password", "age"] // Define allowable fields for update
    const isValidOperation = updates.every((update) => allowedUpdates.includes(update)) // Check if all requested updates are allowable

    // Check if a field from update request body is an allowable field to update using above helper functions
    if(!isValidOperation){
        res.status(400).send({ error: "Invalid updates!" })
    }

    try {
        updates.forEach((update) => req.user[update] = req.body[update]) // Apply each requested update to user object
        req.user.save() // Save updated user object to DB
        res.send(req.user)
    } catch(e) {
        res.status(400).send(e)
    }
})

// Method for deleting a user entry in DB by user ID, requires authentication
router.delete("/users/me", auth, async (req, res) => {
    try {       
        await req.user.deleteOne() // Remove authenticated user from DB
        sendCancelationEmail(req.user.email, req.user.name) // Send cancellation email upon user deletion
        res.send(req.user)
    } catch(e) {
        res.send(e)
    }
})

// Method for searching for a specified user by ID
// Removed as we now have /users/me to get own profile and for security reasons
// router.get("/users/:id", async (req, res) => {
//     const _id = req.params.id // Extract user ID from request parameters

//     try {
//         const user = await User.findById(_id) // Find user by ID
        
//         // If no user found, send 404 response
//         if(!user){
//             return res.status(404).send()
//         }

//         res.status(200).send(user)
//     } catch(e) {
//         res.status(500).send()
//     }

// })

// Multer error handler middleware - catches file upload errors
router.use((error, req, res, next) => {
    if (error instanceof multer.MulterError) {
        if (error.code === 'LIMIT_FILE_SIZE') {
            return res.status(400).send({ error: 'File size exceeds 1MB limit' })
        }
    } else if (error) {
        return res.status(400).send({ error: error.message })
    }
    next()
})

// Export the router to be used in other parts of the application
module.exports = router