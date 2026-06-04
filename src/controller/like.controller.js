import mongoose, {isValidObjectId} from "mongoose";
import {Like} from "../models/like.models.js"
import {ApiError} from "../utils/ApiError.js"
import {ApiResponse} from "../utils/ApiResponse.js"
import {asyncHandler} from "../utils/asyncHandler.js"

const toggleVideoLike = asyncHandler(async(req,res)=>{
    const {videoId} = req.params;
    const userId = req.user._id;

    if(!isValidObjectId(videoId)){
        throw new ApiError(400,'Invalid Video Id')
    }

    const existingLike = await Like.findOne({
        video:videoId,
        likedBy:userId
    })

    if(existingLike){
        await existingLike.deleteOne();

        return res.status(200).json(
            new ApiResponse(200,{liked:false},"Video unliked")
        )
    }

    await Like.create({
        video:videoId,
        likedBy:userId
    })

    return res
    .status(200)
    .json(
        new ApiResponse(200,{liked:true},"video Liked")
    )
})

const toggleCommentLike = asyncHandler(async (req, res) => {
    const { commentId } = req.params;
    const userId = req.user._id;

    if (!isValidObjectId(commentId)) {
        throw new ApiError(400, "Invalid commentId");
    }

    const existingLike = await Like.findOne({
        comment: commentId,
        likedBy: userId
    });

    if (existingLike) {
        await existingLike.deleteOne();
        return res.status(200).json(
            new ApiResponse(200, { liked: false }, "Comment unliked")
        );
    }

    await Like.create({
        comment: commentId,
        likedBy: userId
    });

    return res.status(200).json(
        new ApiResponse(200, { liked: true }, "Comment liked")
    );
});

const toggleTweetLike = asyncHandler(async (req, res) => {
    const { tweetId } = req.params;
    const userId = req.user._id;

    if (!isValidObjectId(tweetId)) {
        throw new ApiError(400, "Invalid tweetId");
    }

    const existingLike = await Like.findOne({
        tweet: tweetId,
        likedBy: userId
    });

    if (existingLike) {
        await existingLike.deleteOne();
        return res.status(200).json(
            new ApiResponse(200, { liked: false }, "Tweet unliked")
        );
    }

    await Like.create({
        tweet: tweetId,
        likedBy: userId
    });

    return res.status(200).json(
        new ApiResponse(200, { liked: true }, "Tweet liked")
    );
});

const getLikedVideos = asyncHandler(async(req,res)=>{
    const userId = req.user._id;

    const likedVideos = await Like.aggregate([
        {
            $match:{
                likedBy: new mongoose.Types.ObjectId(userId),
                video:{$exists:true}
            }
        },
        {
            $lookup:{
                from:"videos",
                localField:"video",
                foreignField:"_id",
                as:"video"
            }
        },
        {
            $unwind:"$video"
        },
        {
            $project:{
                _id:0,
                video:1
            }
        }
    ])

    return res
    .status(200)
    .json(
        new ApiResponse(200,likedVideos,"Liked Videos fetched")
    )
})

export {
    toggleCommentLike,
    toggleVideoLike,
    toggleTweetLike,
    getLikedVideos
};