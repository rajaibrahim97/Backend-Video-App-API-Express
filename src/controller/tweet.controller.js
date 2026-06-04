import mongoose, { isValidObjectId } from "mongoose"
import {Tweet} from "../models/tweet.models.js";
import {User} from "../models/user.models.js"
import {ApiError} from "../utils/ApiError.js"
import {ApiResponse} from "../utils/ApiResponse.js"
import {asyncHandler} from "../utils/asyncHandler.js"

const createTweet = asyncHandler(async(req,res)=>{
    const {content} = req.body;
    
    if(!content||content.trim()===""){
        throw new ApiError(400,"Tweet content is required")
    }

    const tweet = await Tweet.create({
        content:content.trim(),
        owner:req.user._id
    })
    return res
    .status(201)
    .json(
        new ApiResponse(201,tweet,"Tweet created successfully")
    )
});


const getUserTweets = asyncHandler(async(req,res)=>{
    const {userId} = req.params;

    if(!isValidObjectId(userId)){
        throw new ApiError(400,"Invalid UserId")
    }

    const tweets = await Tweet.aggregate([
        {
            $match:{
                owner: new mongoose.Types.ObjectId(userId)
            }
        },
        {
            $sort:{
                createdAt: -1
            }
        },
        {
            $lookup:{
                from:"users",
                localField:"owner",
                foreignField:"_id",
                as:"owner",
                pipeline:[
                    {$project:{fullName:1,username:1,avatar:1}}
                ]
            }
        },
        {$unwind:"$owner"}
    ])

    return res
    .status(200)
    .json(
        new ApiResponse(200,tweets,"User tweets fecthed succcessfully")
    )
});

const updateTweet = asyncHandler(async(req,res)=>{
    const {tweetId} = req.params;
    const {content} = req.body;

    if(!isValidObjectId(tweetId)){
        throw new ApiError(400,"Invalid tweetId")
    }

    if(!content || !content.trim()===""){
        throw new ApiError(400,"Tweet Content is required")
    }

    const tweet = await Tweet.findById(tweetId);

    if(!tweet){
        throw new ApiError(400,"Tweet not found")
    }

    if(tweet.owner.toString() !== req.user._id.toString()){
        throw new ApiError(403,"You can only update your own tweets")
    }
    tweet.content = content.trim();
    await tweet.save();

    return res.status(200).json(
        new ApiResponse(200,tweet,"Tweet upated successfully")
    )
});

const deleteTweet = asyncHandler(async(req,res)=>{
    const {tweetId} = req.params;

     if(!isValidObjectId(tweetId)){
        throw new ApiError(400,"Invalid tweetId")
    }

    const tweet = await Tweet.findById(tweetId);

     if(!tweet){
        throw new ApiError(400,"Tweet not found")
    }

    if(tweet.owner.toString() !== req.user._id.toString()){
        throw new ApiError(403,"You can only delte your own tweets")
    }

    await tweet.deleteOne();

    return res.status(200).json(
        new ApiResponse(200,{},"Twett Deleted Successfully")
    );
});


