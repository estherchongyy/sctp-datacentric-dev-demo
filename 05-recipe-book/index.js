// REQUIRE
const express = require('express');
const { connect } = require('./db');
const { ObjectId } = require('mongodb');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');

require('dotenv').config(); // read from .env file

// SETUP
const app = express();
app.use(express.json()); // tell Express that we are sending and receiving json

//app.use(cors()); // enable CORS for API
//


// ROUTES
// app.get('/test', function(req,res){
//     res.json({
//      "message":"Hello World!"
//    });
// })

async function main() {

    const db = await connect(process.env.MONGO_URI, process.env.MONGO_DB);

    app.get('/test', function (req, res) {
        res.json({
            "message": "Hello World!"
        })
    });

    app.get('/recipes', async function (req, res) {
        const recipes = await db.collection('recipes').find()
            .project({
                name: 1, cuisine: 1, tage: 1
            }).toArray();

        res.json({ recipes }); // "recipes": recipes (key of the object is the exact same name and just init as one)

    });

    app.get('/recipes/:recipeId', async function (req, res) {
        const recipeId = req.params.recipeId;

        const recipe = await db.collection('recipes').findOne({
            _id: new ObjectId(recipeId),
        })

        res.json({ recipe })
    });

    // POST (create) /recipes
    app.post('/recipes', async function (req, res) {

        // test POST function
        // res.json({
        //     'message': "POST /recipes requested"
        // })

        const { name, cuisine, prepTime, cookTime, servings, ingredients, instructions, tags } = req.body;

        // Basic validation
        if (!name || !cuisine || !prepTime || !cookTime || !servings || !ingredients || !instructions || !tags) {
            return res.status(401).json({
                'error': 'Missing required fields'
            });
        }

        // Fetch the cuisine document
        const cuisineDoc = await db.collection('cuisines').findOne({
            name: cuisine
        });

        if (!cuisineDoc) {
            return res.status(401).json({
                'error': 'Invalid cuisine'
            });
        }

        // Fetch the tag documents
        const tagDocs = await db.collection('tags').find({
            name: {
                $in: tags
            }
        }).toArray();

        if (tagDocs.length !== tags.length) {
            return res.status(401).json({
                'error': 'One or more invalid tags'
            });
        }

        // Create the new recipe object
        const newRecipe = {
            name,
            cuisine: {
                _id: cuisineDoc._id,
                name: cuisineDoc.name
            },
            prepTime,
            cookTime,
            servings,
            ingredients,
            instructions,
            tags: tagDocs.map(tag => ({
                _id: tag._id,
                name: tag.name
            }))
        };

        const result = await db.collection('recipes').insertOne(newRecipe);

        res.json({
            'new_recipe_id': result.insertedId
        })
    });

    // PUT (update) /recipes    NEED TO TEST IN ARC FOR THIS
    app.put('/recipes/:recipeId', async function (req, res) {

        const recipeId = req.params.recipeId;
        const { name, cuisine, prepTime, cookTime, servings, ingredients, instructions, tags } = req.body;

        // Basic validation
        if (!name || !cuisine || !prepTime || !cookTime || !servings || !ingredients || !instructions || !tags) {
            return res.status(401).json({
                'error': 'Missing required fields'
            });
        }

        // Fetch the cuisine document
        const cuisineDoc = await db.collection('cuisines').findOne({
            name: cuisine
        });

        if (!cuisineDoc) {
            return res.status(401).json({
                'error': 'Invalid cuisine'
            });
        }

        // Fetch the tag documents
        const tagDocs = await db.collection('tags').find({
            name: {
                $in: tags
            }
        }).toArray();

        if (tagDocs.length !== tags.length) {
            return res.status(401).json({
                'error': 'One or more invalid tags'
            });
        }

        // Create the new recipe object
        const newRecipe = {
            name,
            cuisine: cuisineDoc,
            prepTime,
            cookTime,
            servings,
            ingredients,
            instructions,
            tags: tagDocs
        };

        // for updating, we use updateOne, it has two parameters
        // - 1st parameter: critera for updating, or which document do we want to update
        // - 2nd parameter: the new document we want to overwrite the old one
        const result = await db.collection('recipes').updateOne({
            _id: new ObjectId(recipeId)
        }, {
            "$set": newRecipe
        });

        if(result.matchedCount === 0) {
            return res.status(401).json({
                'error': "Recipe not found"
            });
        };

        res.json({
            'message':'Recipe has been updated successfully!'
        });
    });

    // DELETE /recipes          NEED TO TEST IN ARC FOR THIS
    app.put('/recipes/:recipeId', async function (req, res) {

        const recipeId = req.params.recipeId;

        const result = await db.collection('recipes').deleteOne({
            _id: new ObjectId(recipeId)
        });

        if(result.deletedCount === 0) {
            return res.status(401).json({
                'error': "unable to find recipe"
            });
        };

        res.json({
            'message':'Recipe has been deleted successfully!'
        });
    });

    // POST /users
    app.post('/users', async function (req, res) {
        const result = await db.collection("users").insertOne({
            'email': req.body.email,
            'password': await bcrypt.hash(req.body.password, 12)
        });

        res.json({
            "message": "New user account",
            "result": result
        })
    });


    // const generateAccessToken = (id, email) => {
    //     return jwt.sign({
    //         'user_id': id,
    //         'email': email
    //     }, process.env.TOKEN_SECRET, {
    //         expiresIn: "1h"
    //     });

    }
    main();

    // START SETUP (Don't put any routes after this line)
    app.listen(3000, function () {
        console.log("Server has started");
    })