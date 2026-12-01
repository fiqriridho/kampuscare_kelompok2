const express = require("express");
const authMiddleware = require("../middleware/auth");
const { getAllRooms } = require("../data/rooms");

const router = express.Router();

router.get("/", authMiddleware, async (req, res, next) => {
  try {
    const rooms = await getAllRooms();
    return res.json(rooms);
  } catch (error) {
    next(error);
  }
});

module.exports = router;
