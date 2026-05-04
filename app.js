const express = require("express");
const app = express();
//const bodyParser = require("body-parser");
const mongoose = require("mongoose");
const Listing = require("./models/listing.js");
const path = require("path");
const methodOverride = require("method-override");
app.use(methodOverride("_method"));
const ejsMate = require("ejs-mate");
const wrapAsync = require("./utils/wrapAsync.js");
const ExpressError = require("./utils/ExpressError.js");
const{listingSchema}=require("./schema.js");
const Review = require("./models/review.js");

const MONGO_URL = "mongodb://127.0.0.1:27017/wanderlust";

main().then(()=> {
    console.log("Connected to MongoDB");
})
.catch((err)=>{
    console.log("Error connecting to MongoDB", err);
});

async function main(){
    await mongoose.connect(MONGO_URL);
}

app.use(express.urlencoded({ extended: true }));

app.set("view engine","ejs");
app.set("views", path.join(__dirname, "views"));
app.engine('ejs', ejsMate);
app.use(express.static(path.join(__dirname, "/public")));


//creating basic API
app.get("/",(req,res)=>{
    res.send("Hello World");
})
/*
app.get("/testListing",async(req,res)=>{
    let sampleListing = new Listing({
        title: "My new villa",
        description: "A beautiful villa in the by the beach",
        price: 50000,
        location: "Calungute,Goa",
        country: "India"
    });
    await sampleListing.save();
    console.log("Sample listing saved");
    res.send("Successful testing");
});
*/
//index route
app.get("/listings", wrapAsync(async(req,res)=>{
    const allListings = await Listing.find({});
    res.render("./listings/index.ejs",{allListings});
}));

app.get("/listings/new",(req,res)=> {
    res.render("listings/new.ejs");
});

//show route
/*app.get("/listings/:id", async(req, res)=> {
    let {id}=req.params;
    const listing = await Listing.findById(id.trim());
    res.render("listings/show.ejs", {listing});
});*/



//create Route
app.post("/listings",
    wrapAsync( async(req, res)=>{
        //if(!req.body.listing){
        //    throw new ExpressError(400,"Send valid data for listing");
        //}

        let result = listingSchema.validate(req.body);
        console.log(result);
        if(result.error){
            throw new ExpressError(400,result.error);
        }
        const newListing = new Listing(req.body.listing);
        await newListing.save();
        //res.redirect(`/listings/${newListing._id}`);
        res.redirect("/listings");
}));

//Edit Route
app.get("/listings/:id/edit", wrapAsync(async(req,res)=>{
    let { id } = req.params;
    //if (!mongoose.Types.ObjectId.isValid(id.trim())) {
    //    return res.status(400).send("Invalid listing ID");
    //}
    const listing = await Listing.findById(id.trim());
    //if (!listing) return res.status(404).send("Listing not found");
    res.render("listings/edit.ejs", { listing });
}));

//update query
app.put("/listings/:id", wrapAsync(async (req, res) => {
    let { id } = req.params;
    let updatedListing = await Listing.findByIdAndUpdate(id.trim(), { ...req.body.listing }, { new: true });
    res.redirect(`/listings/${id}`);
}));

//delete route
app.delete("/listings/:id",wrapAsync(async(req,res)=>{
    let {id} = req.params;
    let deletedListing = await Listing.findByIdAndDelete(id.trim());
    console.log(deletedListing);
    res.redirect("/listings");
}));

//Reviews
//Post Riute
app.post("/listings/:id/reviews", async(req, res) => {
    let listing = await Listing.findById(req.params.id);
    let newReview = new Review(req.body.review);

    listing.reviews.push(newReview);

    await newReview.save();
    await listing.save();

    res.redirect(`/listings/${listing._id}`)
});


app.get("/listings/:id", wrapAsync(async (req, res) => {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id.trim())) {
        return res.status(400).send("Invalid listing ID");
    }
    const listing = await Listing.findById(id.trim());
    if (!listing) return res.status(404).send("Listing not found");
    res.render("listings/show.ejs", { listing });
}));
/*app.all("/*",(req, res, next) => {
    next(new ExpressError(404, "Page Not Found!"));
});

app.use((err, req, res, next)=>{
    //console.log("ERROR MIDDLEWARE HIT:",err);
    let {statusCode=500, message="something went wrong!"} = err;
    //res.status(statusCode).send(message);
    res.status(statusCode).render("error.ejs",{message});
});
*/
// Catch-all (for any route not handled above)
app.use((req, res, next) => {
    next(new ExpressError(404, "Page Not Found!"));
});

// Error handler
app.use((err, req, res, next) => {
    const { statusCode = 500, message= "Something went wrong" } = err;
    res.status(statusCode).render("listings/error.ejs", { err });
});



//starting the server
app.listen(8001,()=>{
    console.log("Server is running on/or listening to port 8001");
});