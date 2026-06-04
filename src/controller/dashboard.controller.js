import mongoose, { isValidObjectId } from "mongoose";
import { Subscription } from "../models/subscription.models.js";
import {Video} from "../models/video.models.js";
import {User} from "../models/user.models.js";
import {ApiError} from "../utils/ApiError.js";
import {ApiResponse} from "../utils/ApiResponse.js";
import {asyncHandler} from "../utils/asyncHandler.js";

const getChannelStats = asyncHandler(async(req,res)=>{
    const userId = new mongoose.Types.ObjectId(req.use._id);

    if(!isValidObjectId(userId)){
        throw new ApiError(400,"Invalid UserId")
    };

    const stats = await Video.aggregate([
        {
            $match:{
                owner:userId
            }
        },
        {
            $lookup:{
                from:"subscriptions",
                localField:"owner",
                foreignField:"channel",
                as:"subscriber"
            }
        },
        {
            $lookup:{
                from:"likes",
                localField:"_id",
                foreignField:"video",
                as:"likes"
            }
        },
        {
            _id:"$owner",
            totalVideos:{sum:1},
            totalViews:{$sum:"$views"},
            totalLikes:{$sum:{$size:"$likes"}},
            totalSubscribers:{$first:{$size:"$subscribers"}}
        }
    ]);

    return res
    .status(200)
    .json(
        new ApiResponse(
            200,{
                totalVideos:stats[0]?.totalVideos || 0,
                totalViews:stats[0]?.totalViews || 0,
                totalLikes:stats[0]?.totalLikes || 0,
                totalSubscribers:stats[0]?.totalSubscribers || 0,
            },"Channel Stats Fetched Successfully"
        )
    )
});


const getChannelVideos = asyncHandler(async(req,res)=>{
    const userId = req.user._id;
    
    const videos = await Video.aggregate([
    {
            $match:{
            owner:new mongoose.Types.ObjectId(userId)
        }
    },
    {$sort:{createdAt:-1}},
    {
        $project:{
            videoFile:1,
            title:1,
            description:1,
            views:1,
            isPublished:1,
            createdAt:1
        }
    }
    ])

    return res
    .status(200)
    .json(
        new ApiResponse(200,videos,"Channel Videos Fetched Successfully")
    )
})

export {
    getChannelStats,
    getChannelVideos
}