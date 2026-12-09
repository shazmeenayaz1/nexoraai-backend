import { trackTool } from "../Middleware/toolUsage.js";
import express from 'express';
import { translateText } from '../Controllers/translatorController.js';

const router = express.Router();

router.post('/translate', trackTool("ai-translator"), translateText);

export default router;
