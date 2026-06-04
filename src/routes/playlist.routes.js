import {Router} from "express";
import {
    createPlaylist,
    getUserPlaylists,
    getUserPlaylistById,
    addVideoToPlaylist,
    removeVideoFromPlaylist,
    deletePlaylist,
    updatePlaylist
} from '../controller/playlist.controller.js';
import { verifyJWT } from "../middleware/auth.middleware";

const router = Router();

router.use(verifyJWT);

router.route("/").post(createPlaylist)

router.route("/:playlistId")
.get(getUserPlaylistById)
.patch(updatePlaylist)
.delete(deletePlaylist);

router.route("/add/:videoId/:playlistId").patch(addVideoToPlaylist);
router.route("/remove/:videoId/:playlistId").patch(removeVideoFromPlaylist);

router.route("/user/:userId").get(getUserPlaylists);

export default router;