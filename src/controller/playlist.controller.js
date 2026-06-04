import mongoose, { isValidObjectId } from "mongoose";
import { Playlist } from "../models/playlist.model.js";
import { User } from "../models/user.models.js";
import { ApiError } from "../utils/ApiError.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import { asyncHandler } from "../utils/asyncHandler.js";

const createPlaylist = asyncHandler(async (req, res) => {
    const { name, description } = req.body;

    if (!name || !description) {
        throw new ApiError(400, "Name and description are required")
    }

    const playlist = await Playlist.create({
        name,
        description,
        owner: req.user._id
    });

    return res.status(201)
        .json(
            new ApiResponse(201, playlist, "Playlist created successfully")
        )
});

const getUserPlaylists = asyncHandler(async (req, res) => {
    const { userId } = req.params;

    if (!isValidObjectId(userId)) {
        throw new ApiError(400, "Invalid user id")
    };

    const playlists = await Playlist.aggregate([
        {
            $match: {
                owner: new mongoose.Types.ObjectId(userId)
            }
        },
        {
            $lookup: {
                from: "videos",
                localField: "videos",
                foreignField: "_id",
                as: "videos"
            }
        },
        {
            $addFields: {
                totalFields: { $size: "$videos" }
            }
        }
    ])

    return res
        .status(200)
        .json(
            new ApiResponse(200, playlists, "User playlists fetched")
        )
})

const getUserPlaylistById = asyncHandler(async (req, res) => {
    const { playlistId } = req.params;

    if (!isValidObjectId(playlistId)) {
        throw new ApiError(400, "Invalid PlaylistId")
    }

    const playlist = await Playlist.aggregate([
        {
            $match: {
                _id: new mongoose.Types.ObjectId(playlistId)
            }
        },
        {
            $lookup: {
                from: "videos",
                localField: "videos",
                foreignField: "_id",
                as: "videos"
            }
        },
        {
            $lookup: {
                from: "users",
                localField: "owner",
                foreignField: "_id",
                as: "owner",
                pipeline: [
                    {
                        $project: {
                            fullName: 1,
                            username: 1,
                            avatar: 1
                        }
                    }
                ]
            }
        },
        { $unwind: "$owner" }
    ])
    if (!playlist.length) {
        throw new ApiError(404, "Playlist not found")
    }

    return res
        .status(200)
        .json(
            new ApiResponse(200, playlist[0], "Playlist fetched")
        )
})

const addVideoToPlaylist = asyncHandler(async (req, res) => {
    const { playlistId, videoId } = req.params;

    if (!isValidObjectId(playlistId || videoId)) {
        throw new ApiError(400, "Invalid playlist or video Id")
    }

    const playlist = await Playlist.findOneAndUpdate({
        _id: playlistId,
        owner: req.user._id
    },
        {
            $addToSet: { video: videoId }
        },
        { new: true }
    )

    if (!playlist) {
        throw new ApiError(404,"Playlist not found or unauthorized");
    }

    return res
    .status(200)
    .json(new ApiResponse(200,playlist,"Video Added to playlist"))
})

const removeVideoFromPlaylist = asyncHandler(async (req, res) => {
    const { playlistId, videoId } = req.params;

    if (!isValidObjectId(playlistId || videoId)) {
        throw new ApiError(400, "Invalid playlist or video Id")
    }

    const playlist = await Playlist.findOneAndUpdate({
        _id: playlistId,
        owner: req.user._id
    },
        {
            $pull: { video: videoId }
        },
        { new: true }
    )

    if (!playlist) {
        throw new ApiError(404,"Playlist not found or unauthorized");
    }

    return res
    .status(200)
    .json(new ApiResponse(200,playlist,"Video Removed from playlist"))
})

const updatePlaylist = asyncHandler(async (req, res) => {
    const { playlistId } = req.params;
    const {name, description } = req.body;

    if (!isValidObjectId(playlistId || videoId)) {
        throw new ApiError(400, "Invalid playlist or video Id")
    }

    const playlist = await Playlist.findOneAndUpdate({
        _id: playlistId,
        owner: req.user._id
    },
        {
            $set: {
                ...(name && {name}),
                ...(description && {description})
             }
        },
        { new: true }
    )

    if (!playlist) {
        throw new ApiError(404,"Playlist not found or unauthorized");
    }

    return res
    .status(200)
    .json(new ApiResponse(200,playlist,"Playlist Updated Sucessfully"))
})

const deletePlaylist = asyncHandler(async(req,res)=>{
    const {playlistId} = req.params;

    if(!isValidObjectId(playlistId)){
        throw new ApiError(400,"Invalid playlist id")
    }

    const playlist = await Playlist.findOneAndDelete({
        _id:playlistId,
        owner:req.user._id
    })

    if(!playlist){
        throw new ApiError(404,"Playlist not found or unauthorized")
    }

    return res
    .status(200)
    .json(new ApiResponse(200,{},"Playlist deleted"))
})


export {
    createPlaylist,
    getUserPlaylists,
    getUserPlaylistById,
    addVideoToPlaylist,
    removeVideoFromPlaylist,
    deletePlaylist,
    updatePlaylist
}