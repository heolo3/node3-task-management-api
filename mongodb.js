// const mongodb = require("mongodb")
// const MongoClient = mongodb.MongoClient
// const ObjectID = mongodb.ObjectID

const { MongoClient, ObjectID } = require("mongodb")


const connectionURL = "mongodb://127.0.0.1:27017"
const databaseName = "task-manager"

MongoClient.connect(connectionURL, (error, client) => {
    if(error){
        return console.log("Unable to connect to database.")
    }

    const db = client.db(databaseName)

    // db.collection("users").updateOne({ _id: new ObjectID("6938934a12ab0d63903aa009")}, 
    // {
    //     $set: {
    //         name: "Charles"
    //     }
    // }).then((result) => {
    //     console.log(result)
    // }).catch((error) => {
    // console.log(error)
    // })

    // db.collection("tasks").updateMany({ completed: true },
    //     {
    //         $set: {
    //             completed: false
    //         }
    //     }
    // ).then((result) => {
    //     console.log(result.modifiedCount)
    // }).catch((error) => {
    //     console.log(error)
    // })

    db.collection("tasks").removeOne({ description: "Wash dishes" }).then((result) => {
        console.log(result)
    }).catch((error) => {
        console.log(error)
    })


})