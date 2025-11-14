import { Router } from "express";
import { printLabel } from "../../controller/printer/Zebra.js";

const router = Router();

router.post("/", printLabel);

export default router;
