import mongoose, { isValidObjectId } from "mongoose";
import { Video } from "../models/video.models.js";
import { User } from "../models/user.models.js";
import { ApiError } from "../utils/ApiError.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { uploadOnCloudinary } from "../utils/cloudinary.js";

const getAllVideos = asyncHandler(async (req, res) => {
    const { page = 1, limit = 20, query, sortBy, sortType, userId } = req.params;

    const matchStage = {
        isPublished: true
    }

    // search by title or description

    if (query) {
        matchStage.$or = [
            { title: { $regex: query, $options: "i" } },
            { description: { $regex: query, $options: "i" } }
        ]
    }

    if (userId) {
        if (!isValidObjectId) {
            throw new ApiError(400, "Invalid UserId")
        }
        matchStage.owner = new mongoose.Types.ObjectId(userId)
    }

    const sortStage = {
        [sortBy]: sortType === "asc" ? 1 : -1
    }

    const aggregate = Video.aggregate([
        { $match: matchStage },
        { $sort: sortStage },
        {
            $lookup: {
                from: "User",
                localField: "owner",
                foreignField: "_id",
                as: "owner",
                pipeline: [
                    {
                        $project: {
                            username: 1,
                            fullName: 1,
                            avatar: 1
                        }
                    }
                ]
            }
        },
        { $unwind: "$owner" }
    ])

    const options = {
        page: Number(page),
        limit: Number(limit)
    };

    const videos = await Video.aggregatePaginate(aggregate, options);

    return res.status(200).json(
        new ApiResponse(200, videos, "Videos Fetched Successfully")
    )
});

const publishAVideo = asyncHandler(async (req, res) => {
    // check the title and description
    // check video file 
    // upload on loacl server and check
    // upload on cloudinary and check 
    // delete after uploading
    // save the url,description,title and etc on db
    // check if saved 
    // return the res

    const { title, description } = req.body;

    if (!title || !description) {
        throw new ApiError(400, "Title and Description are required")
    }

    const videoLocalPath = req.files?.videoFile?.[0]?.path;

    if (!videoLocalPath) {
        throw new ApiError(400, "Video File is Missing")
    };

    const thumbnailLocalPath = req.files?.thumbnail?.[0]?.path;


    if (!thumbnailLocalPath) {
        throw new ApiError(400, "Thumbnail File is Missing")
    };

    const uploadVideoOnCloudinary = await uploadOnCloudinary(videoLocalPath);

    if (!uploadVideoOnCloudinary) {
        throw new ApiError(500, "Failed to upload video")
    }
    const uploadThumbnailOnCloudinary = await uploadOnCloudinary(thumbnailLocalPath);

    if (!uploadVideoOnCloudinary) {
        throw new ApiError(500, "Failed to upload thumbnail")
    }

    const video = await Video.create({
        videoFile: uploadVideoOnCloudinary.url,
        thumbnail:uploadThumbnailOnCloudinary.url,
        title,
        description,
        duration: uploadVideoOnCloudinary.duration,
        owner: req.user._id
    })

    return res
        .status(201)
        .json(
            new ApiResponse(201, video, "Video Published Succesfully")
        )
});

const getVideoById = asyncHandler(async (req, res) => {
    // get video id through prams and check
    // perform a db query by id 
    // check the res
    // return the res
    const { videoId } = req.params;

    if (!videoId) {
        throw new ApiError(400, "No video ID provided")
    }

    const video = await Video.findById({ videoId })
    if (!video) {
        throw new ApiError(500, "Video File Fecting failed")
    }

    return
    res.
        status(200)
        .json(
            new ApiResponse(200, video, "Video File Fatched succesfully")
        )

})

const updateVideo = asyncHandler(async (req, res) => {
    const { videoId } = req.params;

    if (!videoId) {
        throw new ApiError(400, "No video ID provided")
    }
    const { title, description } = req.body;

    const thumbnailLocalPath = req.file?.path;

    if (!thumbnailLocalPath) {
        throw new ApiError(400, "Thumbnail File is missing")
    }

    const uploadThumbnailOnCloudinary = await uploadOnCloudinary(thumbnailLocalPath)

    const video = await Video.findByIdAndUpdate(videoId, {
        $set: {
            thumbnail:uploadThumbnailOnCloudinary.url,
            title,
            description
        }
    })

    if(!video){
        throw new ApiError(500,"Failed to Update the Video")
    }

    return res
    .status(201)
    .json(
        new ApiResponse(201,video,"Video Updated Successfully")
    )
})

const deleteVideo = asyncHandler(async (req, res) => {
    const { videoId } = req.params;

    if(!videoId){
        throw new ApiError(400, "No video ID provided")
    }

    const deletedVideo = await Video.findByIdAndDelete({videoId})

    return res
    .status(200)
    .json(
        new ApiResponse(200,{},"Video File deleted succcesfully")
    )

})

const togglePublishStatus = asyncHandler(async(req,res)=>{
    const {videoId} = req.params;

    if(!videoId){
        throw new ApiError(400, "No video ID provided")
    }

    const updatedVideo = await Video.findByIdAndUpdate(videoId,{
        $set:{isPublished:{$not:"$isPublished"}}
    })

    if(!updateVideo){
        throw new ApiError(404,"Video not found")
    }

    return res
    .status(200)
    .json(
        new ApiResponse(200,updateVideo,`Video is no ${updateVideo.isPublished ? "published": "unPublished"}`)
    )
})

export {
    getAllVideos,
    publishAVideo,
    getVideoById,
    updateVideo,
    deleteVideo,
    togglePublishStatus
}



