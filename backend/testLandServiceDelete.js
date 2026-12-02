
const mongoose = require("mongoose");
const assert = require("node:assert/strict");

require("dotenv").config({
    path: require("path").join(__dirname, ".env")
});

const LandService = require("./models/LandService");

const {
    deleteLandService
} = require("./controllers/landServiceController");

const TEST_DB = "travlog_delete_test_" + Date.now();

async function runTests() {

    try {

        await mongoose.connect(process.env.MONGODB_URI, {
            dbName: TEST_DB,
            autoIndex: false,
            autoCreate: false
        });

        // SAFETY CHECK

        if (mongoose.connection.name !== TEST_DB) {
            throw new Error("Wrong database. Test aborted.");
        }

        console.log("TEST DATABASE:", mongoose.connection.name);

        // CREATE DUMMY REGION ONLY IN TEST DATABASE

        const region = await LandService.create({

            region: "TEST REGION",

            cities: ["TEST CITY"],

            transfer: [
                {
                    name: "TEST SERVICE A",
                    rates: { 2: 10, 3: 15 }
                },
                {
                    name: "TEST SERVICE B",
                    rates: { 2: 20 }
                }
            ],

            privateTours: [
                {
                    name: "PROTECTED TOUR",
                    price: 50
                }
            ],

            sicTours: [],
            localServices: [],
            meals: []

        });

        const protectedRegion = await LandService.create({
            region: "PROTECTED REGION",
            cities: ["OTHER CITY"],
            transfer: [
                {
                    name: "PROTECTED TRANSFER",
                    rates: { 2: 100 }
                }
            ]
        });

        const before = await LandService
            .findById(region._id).lean();

        const protectedBefore = await LandService
            .findById(protectedRegion._id).lean();

        // CALL ACTUAL DELETE CONTROLLER

        async function callDelete(body) {

            const req = {
                params: { id: region._id.toString() },
                body
            };

            const res = {

                statusCode: 200,

                status(code) {
                    this.statusCode = code;
                    return this;
                },

                json(data) {
                    this.data = data;
                    return this;
                }

            };

            await deleteLandService(req, res);

            return res;

        }

        // TEST 1: DELETE ONE PAX RATE

        let result = await callDelete({
            type: "Transfer",
            serviceName: "TEST SERVICE A",
            pax: 2
        });

        assert.equal(result.data.success, true);

        let expected = structuredClone(before.transfer);

        delete expected[0].rates["2"];

        let data = await LandService
            .findById(region._id).lean();

        assert.ok(data);
        assert.deepEqual(data.transfer, expected);

        console.log("PASS: Only selected Pax deleted");

        // TEST 2: LAST PAX WITHOUT CONFIRMATION

        result = await callDelete({
            type: "Transfer",
            serviceName: "TEST SERVICE A",
            pax: 3,
            confirmDeleteService: false
        });

        assert.equal(result.data.success, false);

        data = await LandService
            .findById(region._id).lean();

        assert.deepEqual(data.transfer, expected);

        console.log("PASS: Unconfirmed deletion blocked");

        // TEST 3: DELETE SELECTED SERVICE

        result = await callDelete({
            type: "Transfer",
            serviceName: "TEST SERVICE A",
            pax: 3,
            confirmDeleteService: true
        });

        assert.equal(result.data.success, true);

        data = await LandService
            .findById(region._id).lean();

        assert.ok(data);

        expected = expected.filter(
            item => item.name !== "TEST SERVICE A"
        );

        assert.deepEqual(data.transfer, expected);

        console.log("PASS: Only selected service deleted");

        // TEST 4: VERIFY OTHER DATA UNCHANGED

        for (const key of Object.keys(before)) {

            if (key === "transfer") continue;

            assert.deepEqual(data[key], before[key]);

        }

        const protectedAfter = await LandService
            .findById(protectedRegion._id).lean();

        assert.deepEqual(protectedAfter, protectedBefore);

        assert.equal(
            await LandService.countDocuments({}),
            2
        );

        console.log("PASS: Region preserved");
        console.log("PASS: Other services unchanged");
        console.log("PASS: Other region unchanged");

        console.log("==========================");
        console.log("ALL DELETE TESTS PASSED");
        console.log("==========================");

    } catch (error) {

        console.error("TEST FAILED:", error.message);
        process.exitCode = 1;

    } finally {

        await mongoose.disconnect();

    }

}

runTests();
