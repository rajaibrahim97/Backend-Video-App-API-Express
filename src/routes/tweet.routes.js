import { Router } from "express";
import {verifyJWT} from "../middleware/auth.middleware.js";

const router = Router();

router.use(verifyJWT);

router.route("/").post();
router.route("/user/:userId").get();
router.route("/:tweetId").patch().delete();

export default router;
