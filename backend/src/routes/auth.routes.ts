import { Router } from "express";
import { registerUser, loginUser } from "../controller/auth.controller";
import { loginLimiter } from "../middleware/loginLimiter";


const router = Router();

router.post("/register", registerUser);
router.post("/login",loginLimiter , loginUser);

export default router;