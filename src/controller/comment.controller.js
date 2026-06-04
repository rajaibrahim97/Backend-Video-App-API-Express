import mongoose, { isValidObjectId } from "mongoose";
import { Video } from "../models/video.models.js";
import { User } from "../models/user.models.js";
import { Comment } from "../models/comment.models.js";
import { ApiError } from "../utils/ApiError.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { uploadOnCloudinary } from "../utils/cloudinary.js";

const getVideoComments = asyncHandler(async(req,res)=>{
    const {videoId} = req.params;

    const {page = 1, limit = 10 } = req.query;

    if(!mongoose.isValidObjectId(videoId)){
        throw new ApiError(400,"Invalid videoId")
    }

    const aggregate = Comment.aggregate([
        {
            $match:{
                video:new mongoose.Types.ObjectId(videoId)
            }
        },
        {
            $sort:{
                createdAt:-1
            }
        },
        {
            $lookup:{
                from:"users",
                localField:"owner",
                foreignField:"_id",
                as:"owner",
                pipeline:[
                    {$project:{username:1, fullName:1, avatar:1}}
                ]
            }
        },
        {$unwind:owner}
    ])

    const options = {
        page:Number(page),
        limit:Number(limit)
    }

    const comments = await Comment.aggregatePaginate(aggregate,options);

    return res
    .status(200)
    .json(
        new ApiResponse(200,comments, "Comments Fetched Successfully")
    )
})

const addComment = asyncHandler(async(req,res)=>{
    const {videoId} = req.params;
    const {comment} = req.body;

    if(!mongoose.isValidObjectId(videoId)){
        throw new ApiError(400,"Invalid Video Id")
    }

    if(!comment || comment.trim() === ""){
        throw new ApiError(400,"Cooment text is required")
    }

    const addedComment = await Comment.create({
        video:videoId,
        owner:req.user._id,
        comment:comment.trim()
    })
    if(!addComment){
        throw new ApiError(400,"Comment adding Failed")
    }

    const commentPayload = await Comment.aggregate([
        {$match:{_id:comment._id}},
        {
            $lookup:{
                from:"users",
                localField:"owner",
                foreignField:"_id",
                as:"owner",
                pipeline:[
                    {$project:{username:1,fullName:1,avatar:1}}
                ]
            }
        },
        {$unwind:"$owner"}
    ])

    return res
    .status(201)
    .json(
        new ApiResponse(201,commentPayload,"Comment Added Succesfully")
    )
})

const updateComment = asyncHandler(async(req,res)=>{
    const {commentId} = req.params;

    const {comment} = req.body;

    if(!mongoose.isValidObjectId(commentId)){
        throw new ApiError(400,"Invalid Comment Id")
    }
    
    if(!comment || comment.trim() === ""){
        throw new ApiError(400,"Cooment text is required")
    }

    const oldComment = await Comment.findById(commentId);

    if(!oldComment) throw new ApiError(404,"Comment not found");
    if(oldComment.owner.toString() !== req.user._id.toString()){
        throw new ApiError(403,"You can only delete your own commments")
    }

    oldComment.comment = comment.trim()

    await oldComment.save()

    const commentPayload = await Comment.aggregate([
        {$match:{_id:oldComment._id}},
        {
            $lookup:{
                from:"users",
                localField:"owner",
                foreignField:"_id",
                as:"owner",
                pipeline:[{$project:{username:1,fullName:1,avatar:1}}]
            }
        },
        {$unwind:true}
    ])

    return res
    .status(200)
    .json(
        new ApiResponse(200,commentPayload,"Comment Updated Successfully")
    )
})

const deleteComment = asyncHandler(async(req,res)=>{
    const {commentId} = req.params;

    if(!mongoose.isValidObjectId(commentId)){
        throw new ApiError(400,"Inavlid commentId")
    }

    const comment = await Comment.findById(commentId);
    if(!comment) throw new ApiError(404,"Comment not found");
    if(comment.owner.toString() !== req.user._id.toString()){
        throw new ApiError(403, "You can only delete your own comment")
    }
})

export {
    getVideoComments,
    addComment,
    updateComment,
    deleteComment
}