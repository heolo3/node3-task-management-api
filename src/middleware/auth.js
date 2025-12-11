const jwt = require("jsonwebtoken")
const User = require("../models/user")

// Middleware function to authenticate user requests
const auth = async (req, res, next) => {
    try {
        const token = req.header("Authorization").replace("Bearer ", "") // Extract token from Authorization header
        const decoded = jwt.verify(token, "thisismynewcourse") // Verify token using secret key
        const user = await User.findOne({ _id: decoded._id, "tokens.token": token }) // Find user with matching ID and token
    
        if (!user) {
            throw new Error() // Throw error if user not found
        }

        req.token = token // Attach token to request object for future use
        req.user = user // Attach user to request object for future use
        next() // Proceed to next middleware or route handler
    } catch(e) {
        res.status(401).send({ error: "Please authenticate." }) // Send 401 Unauthorized if authentication fails
    }

    next()
}

module.exports = auth