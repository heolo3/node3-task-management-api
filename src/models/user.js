const mongoose = require("mongoose")
const validator = require("validator")
const bcrypt = require("bcryptjs")
const jwt = require("jsonwebtoken")
const Tasks = require("./task")

// Define user schema with fields and validation
const userSchema = new mongoose.Schema({
    name: {
        type: String,
        required: true,
        trim: true
    },
    email: {
        type: String,
        required: true,
        unique: true,
        trim: true,
        validate(value){
            // Validate email format using validator library
            if(!validator.isEmail(value)){
                throw new Error("Email is invalid")
            }
        }
    },
    password: {
        type: String,
        required: true,
        trim: true,
        minlength: 7,
        validate(value){
            // Ensure password does not contain the word "password"
            if(validator.contains(value, "password", { ignoreCase: true })){
                throw new Error("Password cannot contain \"password\"")
            }
        }
    },
    age: {
        type: Number,
        default: 0,
        validate(value){
            // Ensure age is a positive number
            if(value < 0){
                throw new Error("Age must be a positive number")
            }
        }
    },
    tokens: [{ 
        // Array of authentication tokens for the user
        token: {
            type: String,
            required: true
        }
    }],
    avatar: {
        type: Buffer // Store avatar image as binary data
    }
}, {
    timestamps: true // Automatically manage createdAt and updatedAt timestamps
})

// Virtual property to establish relationship between User and Tasks in the database
userSchema.virtual("tasks", {
    ref: "Tasks",
    localField: "_id",
    foreignField: "owner"
})

// Static method to find user by email and password for login
userSchema.statics.findByCredentials = async (email, password) => {
    const user = await User.findOne({ email }) // Find user by email

    // If user not found, throw error
    if(!user){
        throw new Error("User not found")
    }   

    const isMatch = await bcrypt.compare(password, user.password) // Compare provided password with stored hashed password

    // If password does not match, throw error
    if(!isMatch){
        throw new Error("Invalid password")
    }

    return user
}

// Model method to hash the plain text password before saving
userSchema.pre('save', async function (next) {
    const user = this

    // Hash the password if it has been modified (or is new)
    if (user.isModified('password')) {
        user.password = await bcrypt.hash(user.password, 8)
    } 

    // next() // Should need to call next here to pass to next middleware method, but causing issues with Postman requests?
})

// Model method to delete user tasks when user is removed
userSchema.pre('deleteOne', {document: true, query: false}, function (next) {
    const user = this

    console.log("Inside pre-remove middleware")
    Tasks.deleteMany({ owner: user._id }) // Delete all tasks associated with the user

    // next()
})

// Instance method to generate auth token for a user
userSchema.methods.generateAuthToken = async function () {
    const user = this

    const token = jwt.sign({ _id: user._id.toString() }, process.env.JWT_SECRET) // Generate JWT token with user ID and secret key
    user.tokens = user.tokens.concat({ token }) // Add token to user's tokens array
    await user.save() // Save updated user with new token

    return token
}

// Instance method to get public profile of user (excluding sensitive info)
userSchema.methods.toJSON = function () {
    const user = this

    const userObject = user.toObject() // Convert Mongoose document to plain object

    delete userObject.password // Remove password field
    delete userObject.tokens // Remove tokens field
    delete userObject.avatar // Remove avatar field
    
    return userObject // Return the sanitized user object
}

// Create User model using the defined schema
const User = mongoose.model("User", userSchema)

// Export the User model for use in other parts of the application
module.exports = User