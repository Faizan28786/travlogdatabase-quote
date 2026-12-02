const express = require("express");

const router = express.Router();
const authMiddleware = require("../middleware/authMiddleware");
const roleMiddleware = require("../middleware/roleMiddleware");

const {
    getLandServices,
    createLandService,
    updateLandService,
    deleteLandService
} = require("../controllers/landServiceController");

// Existing fetching — DON'T CHANGE
router.get("/", getLandServices);

// Add
router.post("/", createLandService);

// Update
router.put("/:id", updateLandService);

// Delete
router.delete("/:id", (req, res) => {
    return res.status(403).json({
        success: false,
        message: "Land Service deletion temporarily disabled"
    });
});
router.delete(
    "/delete-service/:id",
    authMiddleware,
    roleMiddleware("superadmin", "admin"),
    deleteLandService
);
// =====================================================
// ADD SERVICE INTO EXISTING REGION
// =====================================================

router.post(
    "/add-service",

    authMiddleware,

    roleMiddleware("superadmin", "admin"),

    require("../controllers/landServiceController")
        .addServiceToRegion
);


module.exports = router;