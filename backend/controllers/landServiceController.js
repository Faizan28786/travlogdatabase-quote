const LandService = require("../models/LandService");

exports.getLandServices = async (req, res) => {

    try {

        const city = req.query.city;

        if (!city) {

            return res.json([]);

        }

        const data = await LandService.findOne({

            cities: { $regex: new RegExp("^" + city + "$", "i") }

        });

        if (!data) {

            return res.json([]);

        }

        res.json(data);

    }

    catch (err) {

        console.log(err);

        res.status(500).json({

            message: err.message

        });

    }

};
exports.createLandService = async (req, res) => {
    try {

        const service = await LandService.create(req.body);

        res.status(201).json({
            success: true,
            data: service
        });

    } catch (err) {

        console.log(err);

        res.status(500).json({
            success: false,
            message: err.message
        });

    }
};


exports.updateLandService = async (req, res) => {

    try {

        const {
            type,
            serviceName,
            oldServiceName,
            vehicle,
            pax,
            oldPax,
            price,
            adult,
            child
        } = req.body;

        console.log("UPDATE LAND SERVICE REQUEST:", {
            id: req.params.id,
            type,
            serviceName,
            oldServiceName,
            vehicle,
            pax,
            oldPax,
            price
        });

        const fieldMap = {
            "Transfer": "transfer",
            "Private Tour": "privateTours",
            "SIC Tour": "sicTours",
            "Local Service": "localServices",
            "Meal": "meals"
        };

        const field = fieldMap[type];

        if (!field) {

            return res.status(400).json({
                success: false,
                message: "Invalid land service type"
            });

        }

        // Find parent LandService document
        const landService = await LandService.findById(req.params.id);

        if (!landService) {

            return res.status(404).json({
                success: false,
                message: "Land service document not found"
            });

        }

        // Find service inside nested array
        const services = landService[field] || [];

        const serviceIndex = services.findIndex(
            item => String(item.name).trim() === String(oldServiceName).trim()
        );

        if (serviceIndex === -1) {

            console.log("SERVICE NOT FOUND:", {
                field,
                oldServiceName,
                availableServices: services.map(x => x.name)
            });

            return res.status(404).json({
                success: false,
                message: "Service not found"
            });

        }

        const service = services[serviceIndex];

        console.log("SERVICE FOUND:", service);

        // ==========================================
        // UPDATE SERVICE NAME
        // ==========================================

        if (serviceName !== undefined) {

            service.name = String(serviceName).trim();

        }

        // ==========================================
        // UPDATE VEHICLE
        // ==========================================

        if (vehicle !== undefined) {

            service.vehicle = String(vehicle).trim();

        }

        // ==========================================
        // UPDATE RATES
        // ==========================================

        if (
            service.rates &&
            pax !== undefined &&
            pax !== null &&
            pax !== ""
        ) {

            const newPax = String(pax);
            const targetPax = oldPax
                ? String(oldPax)
                : newPax;

            // If pax itself changed
            if (
                oldPax &&
                String(oldPax) !== newPax
            ) {

                delete service.rates[String(oldPax)];

            }

            service.rates[newPax] = Number(price) || 0;

        }

        // ==========================================
        // SIMPLE PRICE SERVICE
        // ==========================================

        else if (
            price !== undefined &&
            service.price !== undefined
        ) {

            service.price = Number(price) || 0;

        }
        // ==========================================
        // UPDATE LOCAL SERVICE ADULT / CHILD RATES
        // ==========================================

        if (type === "Local Service") {

            if (adult !== undefined) {
                service.adult = Number(adult);
            }

            if (child !== undefined) {
                service.child = Number(child);
            }

        }
        // IMPORTANT
        landService.markModified(field);

        await landService.save();

        console.log(
            "LAND SERVICE SAVED:",
            landService[field][serviceIndex]
        );

        return res.json({

            success: true,

            message: "Land service updated successfully",

            data: landService

        });

    } catch (err) {

        console.error(
            "UPDATE LAND SERVICE ERROR:",
            err
        );

        return res.status(500).json({

            success: false,

            message: err.message

        });

    }

};




exports.deleteLandService = async (req, res) => {

    try {

        const { type, serviceName, pax } = req.body || {};

        const regionId = req.params.id;

        const fieldMap = {
            "Transfer": "transfer",
            "Private Tour": "privateTours",
            "SIC Tour": "sicTours",
            "Local Service": "localServices",
            "Meal": "meals"
        };

        if (
            !/^[a-fA-F0-9]{24}$/.test(regionId) ||
            !Object.prototype.hasOwnProperty.call(fieldMap, type) ||
            typeof serviceName !== "string" ||
            !serviceName.trim()
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid service details"
            });
        }

        const field = fieldMap[type];

        const region = await LandService.findById(regionId).lean();

        if (!region) {
            return res.status(404).json({
                success: false,
                message: "Region not found"
            });
        }

        const services = region[field] || [];

        const matches = services.filter(
            item => item.name === serviceName
        );

        if (matches.length !== 1) {
            return res.status(409).json({
                success: false,
                message: "Service missing or duplicate name found"
            });
        }

        const service = matches[0];

        const hasPax =
            pax !== null &&
            pax !== undefined &&
            pax !== "";

        let operation;
        let message;

        // DELETE ONLY SELECTED PAX RATE

        if (hasPax) {

            const paxKey = String(pax);

            if (
                !/^[1-9][0-9]*$/.test(paxKey) ||
                !service.rates ||
                !Object.prototype.hasOwnProperty.call(
                    service.rates, paxKey
                )
            ) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid Pax rate"
                });
            }

            if (Object.keys(service.rates).length > 1) {

                operation = {
                    $unset: {
                        [`${field}.$.rates.${paxKey}`]: ""
                    }
                };

                message = "Selected Pax rate deleted";

            } else {

                if (req.body.confirmDeleteService !== true) {
                    return res.status(400).json({
                        success: false,
                        message: "Service deletion confirmation required"
                    });
                }

                operation = {
                    $pull: {
                        [field]: { name: serviceName }
                    }
                };

                message = "Selected service deleted";

            }

        } else {

            // DELETE ONLY SELECTED SERVICE

            if (req.body.confirmDeleteService !== true) {
                return res.status(400).json({
                    success: false,
                    message: "Service deletion confirmation required"
                });
            }

            operation = {
                $pull: {
                    [field]: { name: serviceName }
                }
            };

            message = "Selected service deleted";

        }

        // UPDATE NESTED DATA ONLY
        // NEVER DELETE REGION DOCUMENT

        const result = await LandService.updateOne(
            {
                _id: regionId,
                $and: [
                    { [field]: services },
                    {
                        [field]: {
                            $elemMatch: {
                                name: serviceName
                            }
                        }
                    }
                ]
            },
            operation,
            { upsert: false }
        );

        if (result.modifiedCount !== 1) {
            return res.status(409).json({
                success: false,
                message: "Service changed. Please refresh."
            });
        }

        return res.json({
            success: true,
            message
        });

    } catch (error) {

        console.error("DELETE SERVICE ERROR:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to delete selected service"
        });

    }

};



// =====================================================
// ADD NEW SERVICE INTO EXISTING REGION
// =====================================================

exports.addServiceToRegion = async (req, res) => {

    try {

        const { regionId, type, service } = req.body || {};

        const fieldMap = {
            "Transfer": "transfer",
            "Private Tour": "privateTours",
            "SIC Tour": "sicTours",
            "Local Service": "localServices",
            "Meal": "meals"
        };

        // VALIDATE REGION

        if (
            typeof regionId !== "string" ||
            !/^[a-fA-F0-9]{24}$/.test(regionId)
        ) {

            return res.status(400).json({
                success: false,
                message: "Please select a valid region"
            });

        }

        // VALIDATE SERVICE TYPE

        if (!Object.prototype.hasOwnProperty.call(
            fieldMap, type
        )) {

            return res.status(400).json({
                success: false,
                message: "Invalid service type"
            });

        }

        const field = fieldMap[type];

        // VALIDATE SERVICE NAME

        if (
            !service ||
            typeof service.name !== "string" ||
            !service.name.trim()
        ) {

            return res.status(400).json({
                success: false,
                message: "Service name is required"
            });

        }

        const newService = {
            name: service.name.trim()
        };

        const validRate = value =>
            typeof value === "number" &&
            Number.isFinite(value) &&
            value >= 0;

        // VEHICLE AND GUIDE

        if (
            type === "Transfer" ||
            type === "Private Tour" ||
            type === "SIC Tour"
        ) {

            newService.vehicle =
                String(service.vehicle || "").trim();

            newService.guide =
                service.guide === true;

        }

        // LOCAL SERVICE PRICING

        if (type === "Local Service") {

            if (
                !validRate(service.adult) ||
                !validRate(service.child)
            ) {

                return res.status(400).json({
                    success: false,
                    message: "Invalid adult or child rate"
                });

            }

            newService.adult = service.adult;
            newService.child = service.child;

        }

        // PAX-WISE PRICING

        else if (
            service.rates &&
            typeof service.rates === "object" &&
            !Array.isArray(service.rates)
        ) {

            const entries = Object.entries(service.rates);

            if (
                !entries.length ||
                entries.some(([pax, rate]) =>
                    !/^[1-9][0-9]*$/.test(pax) ||
                    !validRate(rate)
                )
            ) {

                return res.status(400).json({
                    success: false,
                    message: "Invalid pax-wise rates"
                });

            }

            newService.rates = Object.fromEntries(entries);

        }

        // FIXED PRICE

        else if (
            type !== "Transfer" &&
            validRate(service.price)
        ) {

            newService.price = service.price;

        }

        else {

            return res.status(400).json({
                success: false,
                message: "Valid service pricing is required"
            });

        }

        // CHECK REGION

        const region = await LandService.findById(regionId);

        if (!region) {

            return res.status(404).json({
                success: false,
                message: "Region not found"
            });

        }

        // PREVENT DUPLICATE SERVICE NAME

        const escapedName = newService.name.replace(
            /[.*+?^${}()|[\]\\]/g,
            "\\$&"
        );

        // SAVE INTO EXISTING ARRAY

        const updatedRegion =
            await LandService.findOneAndUpdate(
                {
                    _id: regionId,
                    [`${field}.name`]: {
                        $not: new RegExp(
                            "^" + escapedName + "$",
                            "i"
                        )
                    }
                },
                {
                    $push: {
                        [field]: newService
                    }
                },
                {
                    new: true
                }
            );

        if (!updatedRegion) {

            return res.status(409).json({
                success: false,
                message: "Service already exists or region changed"
            });

        }

        return res.status(201).json({

            success: true,

            message: "Land service added successfully",

            data: updatedRegion

        });

    } catch (error) {

        console.error(
            "ADD LAND SERVICE ERROR:",
            error
        );

        return res.status(500).json({

            success: false,

            message: "Unable to save land service"

        });

    }

};
