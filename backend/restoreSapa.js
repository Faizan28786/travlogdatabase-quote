
const mongoose = require("mongoose");

require("dotenv").config({
    path: require("path").join(__dirname, ".env")
});

const LandService = require("./models/LandService");

const sapa = {

    region: "Sapa",

    cities: ["Sapa", "Ha Giang"],

    transfer: [

        {
            name: "Hanoi Airport → Sapa Hotel (Private)",
            vehicle: "04 / 07 / 16 / 29 Seater",
            isTransfer: true,
            rates: {
                2: 108, 3: 112, 4: 112,
                5: 145, 6: 145, 7: 145, 8: 145,
                9: 342, 10: 342, 11: 342,
                12: 342, 13: 342, 14: 342
            }
        },

        {
            name: "Sapa Hotel → Hanoi Airport (Private)",
            vehicle: "04 / 07 / 16 / 29 Seater",
            isTransfer: true,
            rates: {
                2: 108, 3: 112, 4: 112,
                5: 145, 6: 145, 7: 145, 8: 145,
                9: 342, 10: 342, 11: 342,
                12: 342, 13: 342, 14: 342
            }
        },

        {
            name: "Hanoi Hotel → Sapa (Private)",
            vehicle: "04 / 07 / 16 / 29 Seater",
            isTransfer: true,
            rates: {
                2: 108, 3: 112, 4: 112,
                5: 145, 6: 145, 7: 145, 8: 145,
                9: 342, 10: 342, 11: 342,
                12: 342, 13: 342, 14: 342
            }
        },

        {
            name: "Sapa → Hanoi Hotel (Private)",
            vehicle: "04 / 07 / 16 / 29 Seater",
            isTransfer: true,
            rates: {
                2: 108, 3: 112, 4: 112,
                5: 145, 6: 145, 7: 145, 8: 145,
                9: 342, 10: 342, 11: 342,
                12: 342, 13: 342, 14: 342
            }
        }

    ],

    privateTours: [

        {
            name: "Fansipan Cable Car + Round Transfer",
            rates: {
                2: 64, 3: 57, 4: 55,
                5: 56, 6: 54, 7: 53, 8: 52,
                9: 51, 10: 50, 11: 49,
                12: 48, 13: 47, 14: 46
            }
        },

        {
            name: "Cat Cat Village + Moana Garden",
            rates: {
                2: 37, 3: 34, 4: 32,
                5: 33, 6: 32, 7: 31, 8: 30,
                9: 29, 10: 28, 11: 27,
                12: 26, 13: 25, 14: 24
            }
        },

        {
            name: "Cat Cat Village + Fansipan Cable Car (No Guide)",
            rates: {
                2: 78, 3: 68, 4: 66,
                5: 64, 6: 62, 7: 61, 8: 60,
                9: 59, 10: 58, 11: 57,
                12: 56, 13: 55, 14: 54
            }
        },

        {
            name: "Cat Cat Village + Fansipan Cable Car (With Guide)",
            rates: {
                2: 97, 3: 79, 4: 77,
                5: 73, 6: 71, 7: 70, 8: 68,
                9: 66, 10: 65, 11: 64,
                12: 63, 13: 62, 14: 61
            }
        }

    ],

    sicTours: [],

    localServices: [

        {
            name: "Fansipan Legend Cable Car Ticket",
            adult: 33,
            child: 23
        },

        {
            name: "Fansipan Cable Car + Mono Rail",
            adult: 42,
            child: 32
        },

        {
            name: "Mono Rail Ticket",
            adult: 9,
            child: 9
        },

        {
            name: "Fansipan Peak Rail",
            adult: 7,
            child: 7
        },

        {
            name: "Lunch Buffet - Sun Plaza",
            adult: 12,
            child: 11
        },

        {
            name: "Cable Car + Buffet Combo",
            adult: 44,
            child: 31
        }

    ],

    meals: [

        {
            name: "Indian Meal",
            rates: {
                2: 19, 3: 19, 4: 18,
                5: 18, 6: 17, 7: 17, 8: 16,
                9: 16, 10: 16, 11: 16,
                12: 15, 13: 15, 14: 15
            }
        },

        {
            name: "Dinner Transfer",
            rates: {
                2: 6, 3: 5, 4: 5,
                5: 4, 6: 4, 7: 3, 8: 3,
                9: 3, 10: 3, 11: 3,
                12: 3, 13: 3, 14: 3
            }
        }

    ]

};


async function restoreSapa() {

    try {

        await mongoose.connect(process.env.MONGODB_URI, {
            autoIndex: false,
            autoCreate: false
        });

        console.log("MongoDB Connected");

        console.log(
            "Database:",
            mongoose.connection.name
        );

        const existing = await LandService.findOne({
            region: /^Sapa$/i
        });

        if (existing) {

            console.log("Sapa already exists.");
            console.log("NO CHANGES MADE.");
            return;

        }

        console.log("Sapa document is missing.");

        console.log("Available recovery data:");
        console.log("Transfers:", sapa.transfer.length);
        console.log("Private Tours:", sapa.privateTours.length);
        console.log("SIC Tours:", sapa.sicTours.length);
        console.log("Local Services:", sapa.localServices.length);
        console.log("Meals:", sapa.meals.length);

        // DEFAULT: READ-ONLY CHECK

        if (!process.argv.includes("--restore")) {

            console.log("CHECK ONLY - NO DATA MODIFIED.");
            return;

        }

        // INSERT SAPA ONLY

        const restored = await LandService.create(sapa);

        console.log("SAPA RESTORED SUCCESSFULLY");
        console.log("Document ID:", restored._id.toString());

    } catch (error) {

        console.error("RECOVERY ERROR:", error.message);
        process.exitCode = 1;

    } finally {

        await mongoose.disconnect();

    }

}

restoreSapa();
