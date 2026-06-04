import mongoose, { isValidObjectId } from "mongoose"
import {Subscription} from "../models/subscription.models.js";
import {User} from "../models/user.models.js"
import {ApiError} from "../utils/ApiError.js"
import {ApiResponse} from "../utils/ApiResponse.js"
import {asyncHandler} from "../utils/asyncHandler.js"

const toggleSubscription = asyncHandler(async(req,res)=>{
    const {channelId} = req.params;

    const subscriberId = req.user._id;

    if(!isValidObjectId(channelId)){
        throw new ApiError(400,"Invalid ChannelId")
    }

    if(channelId.toString()===subscriberId.toString()){
        throw new ApiError(400,"You cannot subscribe to yourself")
    }

    const existingSubscription = await Subscription.findOne({
        channel:channelId,
        subscriber:subscriberId
    })

    if(existingSubscription){
        await existingSubscription.deleteOne();
        return res.status(200)
        .json(
            new ApiResponse(200,{subscribed:false},"Unsubscrribed successfully")
        )
    }

    await Subscription.create({
        channel:channelId,
        subscriber:subscriberId
    })

    return res.status(200)
    .json(
        new ApiResponse(200,{subscribed:true},"Subscribed Succesfully")
    )

    const getUserChannelSubscribers = asyncHandler(async(req,res)=>{
        const {channelId} = req.params;

        if(!isValidObjectId(channelId)){
            throw new ApiError(400,"Invalid channelId");
        }

        const subscriber = await Subscription.aggregate([
            {
                $match:{
                    channel:new mongoose.Types.ObjectId(channelId)
                }
            },
            {
                $lookup:{
                    from:"users",
                    localField:"subscriber",
                    foreignField:"_id",
                    as:"subscriber",
                    pipeline:[{$project:{fullName:1,username:1,avatar:1}}]
                }
            },
            {$unwind:"$subscriber"},
            {
                $project:{
                    _id:0,
                    subscriber:1
                }
            }
        ])
        return res.status(200).json(
        new ApiResponse(200, subscribers, "Subscribers fetched successfully")
    );
    })
})


const getSubscribedChannels = asyncHandler(async(req,res)=>{
    const {subscriberId} = req.params;

    if(!isValidObjectId(subscriberId)){
        throw new ApiError(400,"Invalid SubscriberId")
    }

    const channels = await Subscription.aggregate([
        {
            $match:{
                subscriber: new mongoose.Types.ObjectId(subscriberId)
            }
        },
        {
            $lookup:{
                from:"users",
                localField:"channel",
                foreignField:"_id",
                as:"channel",
                pipeline:[
                    {$project:{fullName:1,username:1,avatar:1}}
                ]
            }
        },
        {$unwind:"$channel"},
        {
            $project:{
                _id:0,
                channel:1
            }
        }
    ])

    return res.status(200).json(
        new ApiResponse(200, channels, "Subscribed channels fetched successfully")
    );
})

export {
    toggleSubscription,
    getSubscribedChannels,
    getUserChannelSubscribers
}