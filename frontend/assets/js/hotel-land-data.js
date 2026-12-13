document.addEventListener("DOMContentLoaded", () => {
    loadHotels();
});
const hotelTab = document.getElementById("hotelTab");
const landTab = document.getElementById("landTab");

hotelTab.addEventListener("click", () => {

    hotelTab.classList.add("active");
    landTab.classList.remove("active");

    loadHotels();

});

landTab.addEventListener("click", () => {

    landTab.classList.add("active");
    hotelTab.classList.remove("active");

    loadLandServices();

});

let hotelData = {};
let landData = [];

let currentSelectedHotel = null;

async function loadHotels(preserveSelection = false) {

    const tree = document.getElementById("hotelTree");

    // =========================================
    // SAVE CURRENT TREE OPEN/CLOSED STATE
    // =========================================

    const expandedTreeItems = [];

    tree.querySelectorAll(".accordion").forEach(header => {

        const body = header.nextElementSibling;

        if (body && body.classList.contains("open")) {

            expandedTreeItems.push(
                header.dataset.treeKey
            );

        }

    });


    // =========================================
    // SAVE CURRENT HOTEL SELECTION
    // =========================================

    const previousSelection = preserveSelection && currentSelectedHotel
        ? {
            hotelName: currentSelectedHotel.hotelName,
            city: currentSelectedHotel.city,
            region: currentSelectedHotel.region || "",
            destination: currentSelectedHotel.destination || ""
        }
        : null;

    try {

        // =========================================
        // LOAD VIETNAM HOTELS
        // =========================================

        const vietnamRes = await fetch(
            CONFIG.API_BASE + "/hotels?destination=Vietnam&_=" + Date.now(),
            {
                cache: "no-store"
            }
        );

        const vietnamResult = await vietnamRes.json();

        // =========================================
        // LOAD INDIA HOTELS
        // =========================================

        const indiaRes = await fetch(
            CONFIG.API_BASE + "/hotels?destination=India&_=" + Date.now(),
            {
                cache: "no-store"
            }
        );

        const indiaResult = await indiaRes.json();

        console.log("VIETNAM HOTELS:", vietnamResult);
        console.log("INDIA HOTELS:", indiaResult);

        // =========================================
        // GET ARRAYS
        // =========================================

        const vietnamHotels =
            vietnamResult.hotels ||
            vietnamResult.data ||
            [];

        const indiaHotels =
            indiaResult.hotels ||
            indiaResult.data ||
            [];

        // =========================================
        // LOAD LAND DATA
        // =========================================

        const landRes = await fetch(
            CONFIG.API_BASE + "/land-services"
        );

        const landResult = await landRes.json();

        if (landResult.success) {
            landData = landResult.data;
        }

        // =========================================
        // BUILD VIETNAM DATA
        // SAME STRUCTURE AS BEFORE
        // =========================================

        const vietnamData = {};

        vietnamHotels.forEach(hotel => {

            const region =
                hotel.region ||
                hotel.destination ||
                "Vietnam";

            if (!vietnamData[region]) {
                vietnamData[region] = {};
            }

            if (!vietnamData[region][hotel.city]) {
                vietnamData[region][hotel.city] = [];
            }

            vietnamData[region][hotel.city].push(hotel);

        });

        // =========================================
        // BUILD INDIA DATA
        //
        // India:
        // State -> City -> Hotels
        // =========================================

        const indiaData = {};

        indiaHotels.forEach(hotel => {

            const state =
                hotel.region ||
                "Other";

            if (!indiaData[state]) {
                indiaData[state] = {};
            }

            if (!indiaData[state][hotel.city]) {
                indiaData[state][hotel.city] = [];
            }

            indiaData[state][hotel.city].push(hotel);

        });

        console.log("VIETNAM DATA:", vietnamData);
        console.log("INDIA DATA:", indiaData);

        // =========================================
        // COMBINE DATA FOR HOTEL DETAILS
        // =========================================

        hotelData = {
            ...vietnamData,
            ...indiaData
        };

        console.log("FINAL HOTEL DATA:", hotelData);

        // =========================================
        // BUILD FINAL TREE
        // =========================================

        buildHotelTree(vietnamData, indiaData);

        // =========================================
        // RESTORE TREE OPEN/CLOSED STATE
        // =========================================

        document
            .querySelectorAll("#hotelTree .accordion")
            .forEach(header => {

                const treeKey =
                    header.dataset.treeKey;

                if (
                    treeKey &&
                    expandedTreeItems.includes(treeKey)
                ) {

                    const body =
                        header.nextElementSibling;

                    if (body) {
                        body.classList.add("open");
                    }

                    const arrow =
                        header.querySelector(".arrow");

                    if (arrow) {
                        arrow.classList.add("rotate");
                    }

                }

            });


        // =========================================
        // RESTORE PREVIOUS SELECTION
        // =========================================

        if (previousSelection) {

            const hotelItems =
                document.querySelectorAll(".hotelItem");

            let matchingHotelItem = null;

            hotelItems.forEach(item => {

                const sameHotel =
                    item.dataset.hotelName === previousSelection.hotelName;

                const sameCity =
                    item.dataset.city === previousSelection.city;

                const sameRegion =
                    item.dataset.region === previousSelection.region;

                const sameDestination =
                    item.dataset.destination === previousSelection.destination;

                if (
                    sameHotel &&
                    sameCity &&
                    sameRegion &&
                    sameDestination
                ) {
                    matchingHotelItem = item;
                }

            });

            // Hotel still exists
            if (matchingHotelItem) {
                matchingHotelItem.click();
            }
        }

    }

    catch (err) {

        console.error("LOAD HOTEL ERROR:", err);

        tree.innerHTML = "Unable to load hotels.";

    }

}

function buildHotelTree(vietnamHotels, indiaHotels) {

    const tree = document.getElementById("hotelTree");

    tree.innerHTML = "";


    // =====================================================
    // HELPER FUNCTION
    // CREATE CATEGORY / STAR / HOTEL TREE
    // =====================================================

    function buildCityTree(cityBody, hotels) {

        // =========================================
        // CATEGORY
        // =========================================

        const categories = {};

        hotels.forEach(hotel => {

            const cat =
                hotel.category ||
                "Others";

            if (!categories[cat]) {
                categories[cat] = [];
            }

            categories[cat].push(hotel);

        });


        // =========================================
        // SAME CATEGORY ORDER AS EXISTING VIETNAM
        // =========================================

        Object.keys(categories)
            .sort()
            .forEach(category => {

                const catCard =
                    document.createElement("div");

                const catHeader =
                    document.createElement("div");

                catHeader.className =
                    "categoryHeader accordion";
                catHeader.dataset.treeKey =
                    `category|${category}`;


                let stars = "";

                if (category.includes("5")) {
                    stars = "★★★★★";
                }

                else if (category.includes("4")) {
                    stars = "★★★★";
                }

                else if (category.includes("3")) {
                    stars = "★★★";
                }

                else if (category.includes("2")) {
                    stars = "★★";
                }

                else {
                    stars = "★";
                }


                catHeader.innerHTML = `
                    <i class="fa-solid fa-chevron-right arrow"></i>
                    ${stars} (${category})
                `;


                const catBody =
                    document.createElement("div");

                catBody.className =
                    "treeBody";


                catHeader.onclick = () => {

                    catBody.classList.toggle("open");

                    catHeader
                        .querySelector(".arrow")
                        .classList.toggle("rotate");

                };


                catCard.appendChild(catHeader);
                catCard.appendChild(catBody);


                // =========================================
                // UNIQUE HOTELS
                // =========================================

                const uniqueHotels = {};


                categories[category].forEach(hotel => {

                    if (!uniqueHotels[hotel.hotelName]) {

                        uniqueHotels[hotel.hotelName] =
                            hotel;

                    }

                });


                Object.values(uniqueHotels)
                    .forEach(hotel => {

                        const hotelItem =
                            document.createElement("div");

                        hotelItem.className =
                            "hotelItem";

                        hotelItem.dataset.id = hotel._id;
                        hotelItem.dataset.hotelName = hotel.hotelName;
                        hotelItem.dataset.city = hotel.city;
                        hotelItem.dataset.region = hotel.region || "";
                        hotelItem.dataset.destination = hotel.destination || "";


                        hotelItem.innerHTML = `
                            <i class="fa-solid fa-hotel"></i>
                            <span>${hotel.hotelName}</span>
                        `;


                        hotelItem.onclick = () => {

                            document
                                .querySelectorAll(".hotelItem")
                                .forEach(x =>
                                    x.classList.remove("active")
                                );

                            hotelItem.classList.add("active");

                            showHotelDetails(hotel);

                        };


                        catBody.appendChild(hotelItem);

                    });


                cityBody.appendChild(catCard);

            });

    }


    // =====================================================
    // HELPER FUNCTION
    // CREATE REGION -> CITY -> CATEGORY
    // =====================================================

    function createRegion(region, cities) {

        const regionCard =
            document.createElement("div");

        regionCard.className =
            "treeRegion";


        const regionHeader =
            document.createElement("div");

        regionHeader.className =
            "regionHeader accordion";
        regionHeader.dataset.treeKey =
            `region|${region}`;


        regionHeader.innerHTML = `
            <i class="fa-solid fa-chevron-right arrow"></i>
            ${region}
        `;


        const regionBody =
            document.createElement("div");

        regionBody.className =
            "treeBody";


        regionHeader.onclick = () => {

            regionBody.classList.toggle("open");

            regionHeader
                .querySelector(".arrow")
                .classList.toggle("rotate");

        };


        regionCard.appendChild(regionHeader);
        regionCard.appendChild(regionBody);


        // =========================================
        // CITY
        // =========================================

        Object.keys(cities).forEach(city => {

            const cityCard =
                document.createElement("div");


            const cityHeader =
                document.createElement("div");

            cityHeader.className =
                "cityHeader accordion";
            cityHeader.dataset.treeKey =
                `city|${region}|${city}`;


            cityHeader.innerHTML = `
                <i class="fa-solid fa-chevron-right arrow"></i>
                ${city}
            `;


            const cityBody =
                document.createElement("div");

            cityBody.className =
                "treeBody";


            cityHeader.onclick = () => {

                cityBody.classList.toggle("open");

                cityHeader
                    .querySelector(".arrow")
                    .classList.toggle("rotate");

            };


            cityCard.appendChild(cityHeader);
            cityCard.appendChild(cityBody);


            // =========================================
            // CITY -> CATEGORY -> HOTEL
            // =========================================

            buildCityTree(
                cityBody,
                cities[city]
            );


            regionBody.appendChild(cityCard);

        });


        return regionCard;

    }


    // =====================================================
    // 1. VIETNAM
    //
    // EXACTLY EXISTING STRUCTURE
    // =====================================================

    Object.keys(vietnamHotels).forEach(region => {

        const regionCard =
            createRegion(
                region,
                vietnamHotels[region]
            );

        tree.appendChild(regionCard);

    });


    // =====================================================
    // 2. INDIA
    //
    // India is ONE main accordion.
    //
    // India
    //   -> Himachal Pradesh
    //       -> Shimla
    //           -> 3 Star
    //           -> 4 Star
    //           -> 5 Star
    //
    //   -> Uttarakhand
    //       -> Nainital
    //       -> Kausani
    // =====================================================

    if (
        indiaHotels &&
        Object.keys(indiaHotels).length > 0
    ) {

        const indiaCard =
            document.createElement("div");

        indiaCard.className =
            "treeRegion";


        const indiaHeader =
            document.createElement("div");

        indiaHeader.className =
            "regionHeader accordion";


        indiaHeader.innerHTML = `
            <i class="fa-solid fa-chevron-right arrow"></i>
            India
        `;


        const indiaBody =
            document.createElement("div");

        indiaBody.className =
            "treeBody";


        indiaHeader.onclick = () => {

            indiaBody.classList.toggle("open");

            indiaHeader
                .querySelector(".arrow")
                .classList.toggle("rotate");

        };


        indiaCard.appendChild(indiaHeader);
        indiaCard.appendChild(indiaBody);


        // =========================================
        // INDIA STATES / REGIONS
        // =========================================

        Object.keys(indiaHotels).forEach(state => {

            const stateCard =
                document.createElement("div");


            const stateHeader =
                document.createElement("div");

            stateHeader.className =
                "cityHeader accordion";
            stateHeader.dataset.treeKey =
                `state|${state}`;


            stateHeader.innerHTML = `
                <i class="fa-solid fa-chevron-right arrow"></i>
                ${state}
            `;


            const stateBody =
                document.createElement("div");

            stateBody.className =
                "treeBody";


            stateHeader.onclick = () => {

                stateBody.classList.toggle("open");

                stateHeader
                    .querySelector(".arrow")
                    .classList.toggle("rotate");

            };


            stateCard.appendChild(stateHeader);
            stateCard.appendChild(stateBody);


            // =========================================
            // STATE -> CITY -> CATEGORY -> HOTEL
            // =========================================

            Object.keys(indiaHotels[state])
                .forEach(city => {

                    const cityCard =
                        document.createElement("div");


                    const cityHeader =
                        document.createElement("div");

                    cityHeader.className =
                        "cityHeader accordion";
                    cityHeader.dataset.treeKey =
                        `indiaCity|${state}|${city}`;


                    cityHeader.innerHTML = `
                        <i class="fa-solid fa-chevron-right arrow"></i>
                        ${city}
                    `;


                    const cityBody =
                        document.createElement("div");

                    cityBody.className =
                        "treeBody";


                    cityHeader.onclick = () => {

                        cityBody.classList.toggle("open");

                        cityHeader
                            .querySelector(".arrow")
                            .classList.toggle("rotate");

                    };


                    cityCard.appendChild(cityHeader);
                    cityCard.appendChild(cityBody);


                    // =====================================
                    // CITY -> CATEGORY -> HOTEL
                    // =====================================

                    buildCityTree(
                        cityBody,
                        indiaHotels[state][city]
                    );


                    stateBody.appendChild(cityCard);

                });


            indiaBody.appendChild(stateCard);

        });


        // =========================================
        // INDIA ADDED AFTER VIETNAM
        // =========================================

        tree.appendChild(indiaCard);

    }

}
function buildLandTree(data) {

    const tree = document.getElementById("hotelTree");

    tree.innerHTML = "";

    data.forEach(region => {

        const regionCard = document.createElement("div");
        regionCard.className = "treeRegion";

        const regionHeader = document.createElement("div");
        regionHeader.className = "regionHeader accordion";

        regionHeader.innerHTML = `
            <i class="fa-solid fa-chevron-right arrow"></i>
            ${region.region}
        `;

        const regionBody = document.createElement("div");
        regionBody.className = "treeBody";

        regionHeader.onclick = () => {

            regionBody.classList.toggle("open");
            regionHeader.querySelector(".arrow").classList.toggle("rotate");

        };

        regionCard.appendChild(regionHeader);
        regionCard.appendChild(regionBody);

        // ==========================
        // Cities
        // ==========================

        if (region.cities?.length) {

            const cityTitle = document.createElement("div");
            cityTitle.className = "categoryHeader";
            cityTitle.innerHTML = `<i class="fa-solid fa-location-dot"></i> Cities`;

            regionBody.appendChild(cityTitle);

            region.cities.forEach(city => {

                const item = document.createElement("div");
                item.className = "hotelItem";

                item.innerHTML = `
                    <i class="fa-solid fa-location-dot"></i>
                    <span>${city}</span>
                `;

                regionBody.appendChild(item);

            });

        }

        // ==========================
        // Transfers
        // ==========================

        if (region.transfer?.length) {

            const title = document.createElement("div");
            title.className = "categoryHeader";
            title.innerHTML = `
                <i class="fa-solid fa-van-shuttle"></i>
                Transfers
            `;

            regionBody.appendChild(title);

            region.transfer.forEach(service => {
                service._parentId = region._id;

                const item = document.createElement("div");
                item.className = "hotelItem";

                item.innerHTML = `
                    <i class="fa-solid fa-car"></i>
                    <span>${service.name}</span>
                `;

                item.onclick = () => {

                    document.querySelectorAll(".hotelItem")
                        .forEach(x => x.classList.remove("active"));

                    item.classList.add("active");

                    showLandDetails(service, "Transfer");

                };

                regionBody.appendChild(item);

            });

        }

        // ==========================
        // Private Tours
        // ==========================

        if (region.privateTours?.length) {

            const title = document.createElement("div");
            title.className = "categoryHeader";
            title.innerHTML = `
                <i class="fa-solid fa-map"></i>
                Private Tours
            `;

            regionBody.appendChild(title);

            region.privateTours.forEach(service => {
                service._parentId = region._id;

                const item = document.createElement("div");
                item.className = "hotelItem";

                item.innerHTML = `
                    <i class="fa-solid fa-route"></i>
                    <span>${service.name}</span>
                `;

                item.onclick = () => {

                    document.querySelectorAll(".hotelItem")
                        .forEach(x => x.classList.remove("active"));

                    item.classList.add("active");

                    showLandDetails(service, "Private Tour");

                };

                regionBody.appendChild(item);

            });

        }

        // ==========================
        // SIC Tours
        // ==========================

        if (region.sicTours?.length) {

            const title = document.createElement("div");
            title.className = "categoryHeader";
            title.innerHTML = `
                <i class="fa-solid fa-users"></i>
                SIC Tours
            `;

            regionBody.appendChild(title);

            region.sicTours.forEach(service => {
                service._parentId = region._id;

                const item = document.createElement("div");
                item.className = "hotelItem";

                item.innerHTML = `
                    <i class="fa-solid fa-route"></i>
                    <span>${service.name}</span>
                `;

                item.onclick = () => {

                    document.querySelectorAll(".hotelItem")
                        .forEach(x => x.classList.remove("active"));

                    item.classList.add("active");

                    showLandDetails(service, "SIC Tour");

                };

                regionBody.appendChild(item);

            });

        }

        // ==========================
        // Local Services
        // ==========================

        if (region.localServices?.length) {

            const title = document.createElement("div");
            title.className = "categoryHeader";
            title.innerHTML = `
                <i class="fa-solid fa-star"></i>
                Local Services
            `;

            regionBody.appendChild(title);

            region.localServices.forEach(service => {
                service._parentId = region._id;

                const item = document.createElement("div");
                item.className = "hotelItem";

                item.innerHTML = `
                    <i class="fa-solid fa-location-dot"></i>
                    <span>${service.name}</span>
                `;

                item.onclick = () => {

                    document.querySelectorAll(".hotelItem")
                        .forEach(x => x.classList.remove("active"));

                    item.classList.add("active");

                    showLandDetails(service, "Local Service");

                };

                regionBody.appendChild(item);

            });

        }

        // ==========================
        // Meals
        // ==========================

        if (region.meals?.length) {

            const title = document.createElement("div");
            title.className = "categoryHeader";
            title.innerHTML = `
                <i class="fa-solid fa-utensils"></i>
                Meals
            `;

            regionBody.appendChild(title);

            region.meals.forEach(service => {
                service._parentId = region._id;

                const item = document.createElement("div");
                item.className = "hotelItem";

                item.innerHTML = `
                    <i class="fa-solid fa-bowl-food"></i>
                    <span>${service.name}</span>
                `;

                item.onclick = () => {

                    document.querySelectorAll(".hotelItem")
                        .forEach(x => x.classList.remove("active"));

                    item.classList.add("active");

                    showLandDetails(service, "Meal");

                };

                regionBody.appendChild(item);

            });

        }
        makeLandCategoriesCollapsible(regionBody);

        tree.appendChild(regionCard);

    });

}
// ==========================================
// SHOW HOTEL DETAILS
// ==========================================

function showHotelDetails(hotel) {
    currentSelectedHotel = hotel;
    const isIndiaHotel =
        String(hotel.destination || "").trim().toLowerCase() === "india";

    // Header
    document.getElementById("hotelTitle").innerText =
        hotel.hotelName;

    document.getElementById("hotelLocation").innerText =
        `${hotel.city} • ${hotel.region}`;
    document.getElementById("roomTableHead").innerHTML = `
    <tr>
        <th>
            <div class="roomTypeHeader">
                <span>Room Type</span>

                <button
                    type="button"
                    class="addRoomTypeBtn"
                    id="addRoomTypeBtn">
                    <i class="fa-solid fa-plus"></i>
                    Add Room Type
                </button>
            </div>
        </th>

        <th>Meal</th>
        <th>2D1N</th>
        <th>3D2N</th>
<th>Extra Bed</th>
${isIndiaHotel ? "<th>CWB</th>" : ""}
<th>CNB</th>
        <th>Action</th>
    </tr>
`;
    document
        .getElementById("addRoomTypeBtn")
        .addEventListener("click", openAddRoomTypeModal);

    // Summary Card

    document.getElementById("hotelSummary").innerHTML = `

        <div class="summaryGrid">

            <div class="summaryItem">
                <label>Destination</label>
                <span>${hotel.destination}</span>
            </div>

            <div class="summaryItem">
                <label>City</label>
                <span>${hotel.city}</span>
            </div>

            <div class="summaryItem">
                <label>Category</label>
                <span>${hotel.category}</span>
            </div>

            <div class="summaryItem">
                <label>Currency</label>
                <span>${hotel.currency}</span>
            </div>

            <div class="summaryItem">
                <label>Pricing</label>
                <span>${hotel.pricingUnit}</span>
            </div>

            <div class="summaryItem full">
                <label>Note</label>
                <span>${hotel.note || "-"}</span>
            </div>

        </div>

    `;

    // Same Hotel ki saari rooms nikaalo

    let rooms = [];
    const region = hotel.region || "Vietnam";

    hotelData[hotel.region][hotel.city].forEach(r => {

        if (r.hotelName === hotel.hotelName) {

            rooms.push(r);

        }

    });

    rooms.sort((a, b) => a.roomType.localeCompare(b.roomType));

    // Table

    const tbody = document.getElementById("roomTableBody");

    tbody.innerHTML = "";

    rooms.forEach(room => {

        tbody.innerHTML += `

        <tr>

            <td>${room.roomType}</td>

            <td>${room.mealPlan}</td>

            <td>${room.rate2D1N}</td>

            <td>${room.rate3D2N}</td>

<td>${room.extraBed}</td>

${isIndiaHotel
                ? `<td>${room.childWithBed ?? "-"}</td>`
                : ""}

<td>${room.childNoBed}</td>

            <td>

<button
    class="editBtn"
    data-room-id="${room._id}">
    <i class="fa-solid fa-pen"></i>
</button>

<button
    class="deleteBtn"
    onclick="deleteHotelRoom('${room._id}')">
    <i class="fa-solid fa-trash"></i>
</button>

            </td>

        </tr>

        `;

    });
    document.querySelectorAll(".editBtn").forEach(button => {

        button.addEventListener("click", () => {

            const roomId = button.dataset.roomId;

            const room = rooms.find(
                r => String(r._id) === String(roomId)
            );

            if (!room) {
                alert("Room data not found");
                return;
            }

            console.log("EDIT ROOM:", room);

            openEditRoomModal(room);

        });

    });

}

async function deleteHotelRoom(id) {

    if (!id) {
        alert("Room ID not found");
        return;
    }

    const confirmDelete = confirm(
        "Are you sure you want to delete this room?"
    );

    if (!confirmDelete) {
        return;
    }

    // =====================================================
    // SAVE CURRENT HOTEL BEFORE DELETE
    // =====================================================

    const selectedHotelBeforeDelete = currentSelectedHotel
        ? {
            hotelName: currentSelectedHotel.hotelName,
            city: currentSelectedHotel.city,
            region:
                currentSelectedHotel.region ||
                currentSelectedHotel.destination ||
                "Vietnam",
            destination:
                currentSelectedHotel.destination ||
                "Vietnam"
        }
        : null;


    try {

        // =====================================================
        // DELETE ROOM FROM SERVER
        // =====================================================

        const res = await fetch(
            CONFIG.API_BASE + "/hotels/" + id,
            {
                method: "DELETE",
                headers: {
                    "Authorization":
                        `Bearer ${localStorage.getItem("token")}`
                }
            }
        );


        const result = await res.json();

        console.log("DELETE STATUS:", res.status);
        console.log("DELETE RESULT:", result);


        if (!result.success) {

            alert(
                result.message ||
                "Failed to delete room"
            );

            return;
        }


        // =====================================================
        // REMOVE ROOM FROM LOCAL HOTEL DATA
        // =====================================================

        if (selectedHotelBeforeDelete) {

            const region =
                selectedHotelBeforeDelete.region;

            const city =
                selectedHotelBeforeDelete.city;


            if (
                hotelData[region] &&
                hotelData[region][city]
            ) {

                hotelData[region][city] =
                    hotelData[region][city].filter(
                        hotel =>
                            String(hotel._id) !==
                            String(id)
                    );

            }

        }


        // =====================================================
        // FIND CURRENT HOTEL IN LEFT TREE
        // =====================================================

        let hotelItem = null;


        if (selectedHotelBeforeDelete) {

            const hotelItems =
                document.querySelectorAll(
                    ".hotelItem"
                );


            hotelItems.forEach(item => {

                if (
                    item.dataset.hotelName ===
                    selectedHotelBeforeDelete.hotelName &&

                    item.dataset.city ===
                    selectedHotelBeforeDelete.city &&

                    (
                        item.dataset.region || ""
                    ) ===
                    (
                        selectedHotelBeforeDelete.region || ""
                    )
                ) {

                    hotelItem = item;

                }

            });

        }


        // =====================================================
        // CHECK IF CURRENT HOTEL STILL HAS ROOMS
        // =====================================================

        let remainingRooms = [];


        if (
            selectedHotelBeforeDelete &&
            hotelData[
            selectedHotelBeforeDelete.region
            ] &&
            hotelData[
            selectedHotelBeforeDelete.region
            ][
            selectedHotelBeforeDelete.city
            ]
        ) {

            remainingRooms =
                hotelData[
                    selectedHotelBeforeDelete.region
                ][
                    selectedHotelBeforeDelete.city
                ].filter(
                    hotel =>
                        hotel.hotelName ===
                        selectedHotelBeforeDelete.hotelName
                );

        }


        // =====================================================
        // HOTEL STILL HAS ANOTHER ROOM
        // =====================================================

        if (remainingRooms.length > 0) {

            currentSelectedHotel =
                remainingRooms[0];

            showHotelDetails(
                currentSelectedHotel
            );


            // Keep hotel selected in left tree
            if (hotelItem) {

                document
                    .querySelectorAll(".hotelItem")
                    .forEach(item => {

                        item.classList.remove(
                            "active"
                        );

                    });


                hotelItem.classList.add(
                    "active"
                );

            }

        }


        // =====================================================
        // LAST ROOM OF THIS HOTEL WAS DELETED
        // =====================================================

        else {

            // -------------------------------------------------
            // REMOVE HOTEL FROM LEFT TREE
            // -------------------------------------------------

            if (hotelItem) {

                // category card
                const categoryCard =
                    hotelItem.parentElement
                        ? hotelItem.parentElement.parentElement
                        : null;


                // city card
                const cityBody =
                    categoryCard &&
                        categoryCard.parentElement
                        ? categoryCard.parentElement
                        : null;

                const cityCard =
                    cityBody &&
                        cityBody.parentElement
                        ? cityBody.parentElement
                        : null;


                // Save ancestors before removing anything
                const parentCards = [];


                let currentElement =
                    cityCard;


                while (currentElement) {

                    if (
                        currentElement.querySelector &&
                        currentElement.querySelector(
                            ".accordion"
                        )
                    ) {

                        parentCards.push(
                            currentElement
                        );

                    }

                    currentElement =
                        currentElement.parentElement;

                }


                // -------------------------------------------------
                // REMOVE HOTEL
                // -------------------------------------------------

                hotelItem.remove();


                // -------------------------------------------------
                // REMOVE EMPTY CATEGORY / CITY / STATE / REGION
                // -------------------------------------------------

                parentCards.forEach(card => {

                    if (!card.isConnected) {
                        return;
                    }


                    const hasHotel =
                        card.querySelector(
                            ".hotelItem"
                        );


                    if (!hasHotel) {

                        card.remove();

                    }

                });

            }


            // -------------------------------------------------
            // REMOVE FROM LOCAL DATA
            // -------------------------------------------------

            if (selectedHotelBeforeDelete) {

                const region =
                    selectedHotelBeforeDelete.region;

                const city =
                    selectedHotelBeforeDelete.city;


                if (
                    hotelData[region] &&
                    hotelData[region][city]
                ) {

                    delete hotelData[region][city];

                }


                if (
                    hotelData[region] &&
                    Object.keys(
                        hotelData[region]
                    ).length === 0
                ) {

                    delete hotelData[region];

                }

            }


            // -------------------------------------------------
            // CLEAR CURRENT SELECTION
            // -------------------------------------------------

            currentSelectedHotel = null;


            const hotelTitle =
                document.getElementById(
                    "hotelTitle"
                );

            const hotelLocation =
                document.getElementById(
                    "hotelLocation"
                );

            const hotelSummary =
                document.getElementById(
                    "hotelSummary"
                );

            const roomTableBody =
                document.getElementById(
                    "roomTableBody"
                );


            if (hotelTitle) {

                hotelTitle.innerText =
                    "No Hotel Selected";

            }


            if (hotelLocation) {

                hotelLocation.innerText =
                    "";

            }


            if (hotelSummary) {

                hotelSummary.innerHTML =
                    "";

            }


            if (roomTableBody) {

                roomTableBody.innerHTML = `
                    <tr>
                        <td colspan="7">
                            Select hotel to view rooms.
                        </td>
                    </tr>
                `;

            }

        }


        // =====================================================
        // SUCCESS
        // =====================================================

        alert(
            "Room deleted successfully"
        );


    } catch (error) {

        console.error(
            "Delete room error:",
            error
        );

        alert(
            "Unable to delete room"
        );

    }

}
function showLandDetails(service, type) {

    document.getElementById("hotelTitle").innerText = service.name;

    document.getElementById("hotelLocation").innerText = type;

    document.getElementById("hotelSummary").innerHTML = `

        <div class="summaryGrid">

            <div class="summaryItem">
                <label>Service</label>
                <span>${service.name}</span>
            </div>

            <div class="summaryItem">
                <label>Type</label>
                <span>${type}</span>
            </div>

            <div class="summaryItem">
                <label>Vehicle</label>
                <span>${service.vehicle || "-"}</span>
            </div>

            <div class="summaryItem">
                <label>Guide</label>
                <span>${service.guide ? "Included" : "-"}</span>
            </div>

        </div>

    `;

    const tbody = document.getElementById("roomTableBody");
    const tableHead = document.getElementById("roomTableHead");

    tbody.innerHTML = "";

    /* =====================================================
       TABLE HEAD
    ===================================================== */

    if (type === "Transfer") {

        tableHead.innerHTML = `
            <tr>
                <th>Pax</th>
                <th>Price</th>
                <th>Action</th>
            </tr>
        `;

    }

    else if (type === "Private Tour") {

        tableHead.innerHTML = `
            <tr>
                <th>Vehicle</th>
                <th>Price</th>
                <th>Action</th>
            </tr>
        `;

    }

    else if (type === "SIC Tour") {

        tableHead.innerHTML = `
            <tr>
                <th>Vehicle</th>
                <th>Price</th>
                <th>Action</th>
            </tr>
        `;

    }

    else if (type === "Local Service") {
        tableHead.innerHTML = `
        <tr>
            <th>Adult</th>
            <th>Child</th>
            <th>Action</th>
        </tr>
    `;
    }

    else if (type === "Meal") {

        tableHead.innerHTML = `
            <tr>
                <th>Meal</th>
                <th>Adult</th>
                <th>Child</th>
                <th>Action</th>
            </tr>
        `;

    }

    // =========================================
    // LOCAL SERVICE - ADULT / CHILD PRICING
    // =========================================

    if (
        type === "Local Service" &&
        (
            service.adult !== undefined ||
            service.child !== undefined
        )
    ) {

        tbody.innerHTML = `

        <tr>

            <td>
                $${Number(service.adult) || 0}
            </td>

            <td>
                $${Number(service.child) || 0}
            </td>

            <td>

                <button
                    class="editBtn"
                    onclick='openEditLandModal(
                        ${JSON.stringify(service).replace(/&/g, "&amp;").replace(/'/g, "&#39;").replace(/</g, "&lt;").replace(/>/g, "&gt;")},
                        "${type}"
                    )'>
                    <i class="fa-solid fa-pen"></i>
                </button>

                <button
                    class="deleteBtn"
                    onclick='deleteLandService(
                        ${JSON.stringify(service).replace(/&/g, "&amp;").replace(/'/g, "&#39;").replace(/</g, "&lt;").replace(/>/g, "&gt;")},
                        "${type}"
                    )'>
                    <i class="fa-solid fa-trash"></i>
                </button>

            </td>

        </tr>

    `;

        return;
    }
    /* =====================================================
       PER PERSON PRICE
    ===================================================== */

    if (service.price !== undefined && service.price !== null) {

        tbody.innerHTML = `

            <tr>

                <td>
                    Per Person
                </td>

                <td>
                    $${service.price}
                </td>

                <td>

                    <button
                        class="editBtn"
                        onclick='openEditLandModal(
                            ${JSON.stringify(service).replace(/&/g, "&amp;").replace(/'/g, "&#39;").replace(/</g, "&lt;").replace(/>/g, "&gt;")},
                            "${type}",
                            "price"
                        )'>
                        <i class="fa-solid fa-pen"></i>
                    </button>

                    <button
                        class="deleteBtn"
                        onclick='deleteLandService(
                            ${JSON.stringify(service).replace(/&/g, "&amp;").replace(/'/g, "&#39;").replace(/</g, "&lt;").replace(/>/g, "&gt;")},
                            "${type}"
                        )'>
                        <i class="fa-solid fa-trash"></i>
                    </button>

                </td>

            </tr>

        `;

        return;
    }


    /* =====================================================
       RATES OBJECT
    ===================================================== */

    if (service.rates) {

        Object.keys(service.rates).forEach(pax => {

            const price = service.rates[pax];

            tbody.innerHTML += `

                <tr>

                    <td>
                        ${pax} Pax
                    </td>

                    <td>
                        $${price}
                    </td>

                    <td>

                        <button
                            class="editBtn"
                            onclick='openEditLandModal(
                                ${JSON.stringify(service).replace(/&/g, "&amp;").replace(/'/g, "&#39;").replace(/</g, "&lt;").replace(/>/g, "&gt;")},
                                "${type}",
                                "${pax}"
                            )'>
                            <i class="fa-solid fa-pen"></i>
                        </button>

                        <button
                            class="deleteBtn"
                            onclick='deleteLandService(
                                ${JSON.stringify(service).replace(/&/g, "&amp;").replace(/'/g, "&#39;").replace(/</g, "&lt;").replace(/>/g, "&gt;")},
                                "${type}",
                                "${pax}"
                            )'>
                            <i class="fa-solid fa-trash"></i>
                        </button>

                    </td>

                </tr>

            `;

        });

    }

}
async function loadLandServices() {

    const tree = document.getElementById("hotelTree");

    tree.innerHTML = "<div class='loading'>Loading Land Services...</div>";

    try {

        const res = await fetch(
            CONFIG.API_BASE + "/master-data/land-services"
        );

        const result = await res.json();

        if (!result.success) {

            tree.innerHTML = "No Land Service Found";

            return;

        }
        window.landData = result.data;
        buildLandTree(result.data);

    }

    catch (err) {

        console.log(err);

        tree.innerHTML = "Unable to load Land Services";

    }

}
console.log("Hotel/Land Master JS Loaded");
const hotelModal = document.getElementById("hotelModal");
const closeHotelModal = document.getElementById("closeHotelModal");
const cancelHotelBtn = document.getElementById("cancelHotelBtn");

document.getElementById("btnAddHotel").addEventListener("click", () => {
    hotelModal.classList.add("open");
});

closeHotelModal.addEventListener("click", () => {
    hotelModal.classList.remove("open");
});

cancelHotelBtn.addEventListener("click", () => {
    hotelModal.classList.remove("open");
});

// =========================================
// DOMESTIC INDIA REGION → CITY DATA
// =========================================

const indiaRegionCities = {

    "Himachal Pradesh": [
        "Shimla",
        "Manali",
        "Dharamshala",
        "Kasol",
        "Kullu",
        "Dalhousie",
        "Amritsar",
        "Tirthan Valley",
        "Jibhi"
    ],

    "Uttarakhand": [
        "Nainital",
        "Kausani",
        "Ranikhet",
        "Corbett",
        "Haridwar",
        "Rishikesh",
        "Auli",
        "Joshimath",
        "Mussoorie",
        "Kanatal",
        "Dehradun"
    ],

    "Rajasthan": [
        "Jaipur",
        "Ranthambore",
        "Pushkar",
        "Bikaner",
        "Jodhpur",
        "Jaisalmer",
        "Udaipur",
        "Kumbhalgarh",
        "Chittorgarh"
    ],
    "Uttar Pradesh": [
        "Agra",
        "Lucknow",
        "Varanasi",
        "Ayodhya",
        "Mathura",
        "Vrindavan",
        "Prayagraj",
        "Fatehpur Sikri",
        "Gorakhpur",
        "Kanpur",
        "Meerut",
        "Noida",
        "Ghaziabad",
        "Bareilly",
        "Jhansi",
        "Chitrakoot",
        "Sarnath",
        "Kushinagar",
        "Vindhyachal",
        "Barsana",
        "Govardhan",
        "Aligarh",
        "Moradabad"
    ],

    "Golden Triangle": [
        "Delhi",
        "Agra",
        "Jaipur",
        "Vrindavan",
        "Mathura"
    ]

};


// =========================================
// DESTINATION → REGION → CITY
// =========================================

// =========================================
// DESTINATION → REGION → CITY
// =========================================

const vietnamRegionCities = {

    "North Vietnam": [
        "Hanoi",
        "Ha Long",
        "Ninh Binh",
        "Sapa"
    ],

    "Central Vietnam": [
        "Da Nang",
        "Hoi An",
        "Hue",
        "Quang Binh"
    ],

    "South Vietnam": [
        "Ho Chi Minh City",
        "Mekong Delta",
        "Phu Quoc"
    ]

};


function setupHotelLocationDropdowns() {
    const destinationInput = document.getElementById("hotelDestinationInput");
    const regionInput = document.getElementById("hotelRegionInput");
    const cityInput = document.getElementById("hotelCityInput");

    if (!destinationInput || !regionInput || !cityInput) {
        console.log("Hotel location inputs not found");
        return;
    }

    function createButton(id, text, parent) {
        let button = document.getElementById(id);

        if (!button) {
            button = document.createElement("button");
            button.id = id;
            button.type = "button";
            button.className = "blueBtn";
            button.innerHTML = text;
            button.style.marginTop = "8px";
            button.style.width = "100%";
            parent.appendChild(button);
        }

        return button;
    }

    const addRegionBtn = createButton(
        "addHotelRegionBtn",
        '<i class="fa-solid fa-plus"></i> Add Region',
        regionInput.parentElement
    );

    const addCityBtn = createButton(
        "addHotelCityBtn",
        '<i class="fa-solid fa-plus"></i> Add City',
        cityInput.parentElement
    );

    async function loadCities(selectedCity = "") {
        const destination = destinationInput.value.trim();
        const region = regionInput.value;

        cityInput.innerHTML = '<option value="">Select City</option>';
        cityInput.disabled = true;
        addCityBtn.disabled = !destination || !region;

        if (!destination || !region) return;

        let cities = [];

        if (destination.toLowerCase() === "india") {
            cities = [...(indiaRegionCities[region] || [])];
        } else if (destination.toLowerCase() === "vietnam") {
            cities = [...(vietnamRegionCities[region] || [])];
        }

        try {
            const response = await fetch(
                CONFIG.API_BASE +
                "/hotels/cities?destination=" +
                encodeURIComponent(destination) +
                "&region=" +
                encodeURIComponent(region) +
                "&_=" + Date.now(),
                { cache: "no-store" }
            );

            const result = await response.json();

            if (response.ok && result.success) {
                cities = [...new Set([...cities, ...(result.cities || [])])];
            } else {
                console.error("Unable to load saved cities:", result);
            }
        } catch (error) {
            console.error("Load cities error:", error);
        }

        cities.sort((a, b) => a.localeCompare(b));

        cities.forEach(city => {
            const option = document.createElement("option");
            option.value = city;
            option.textContent = city;
            cityInput.appendChild(option);
        });

        if (selectedCity && cities.includes(selectedCity)) {
            cityInput.value = selectedCity;
        }

        cityInput.disabled = false;
        addCityBtn.disabled = false;
    }

    async function loadRegions(selectedRegion = "") {
        const destination = destinationInput.value.trim();

        regionInput.innerHTML = '<option value="">Select Region</option>';
        cityInput.innerHTML = '<option value="">Select City</option>';
        cityInput.disabled = true;

        addRegionBtn.disabled = !destination;
        addCityBtn.disabled = true;

        if (!destination) return;

        let regions = [];

        if (destination.toLowerCase() === "india") {
            regions = Object.keys(indiaRegionCities);
        } else if (destination.toLowerCase() === "vietnam") {
            regions = Object.keys(vietnamRegionCities);
        }

        try {
            const response = await fetch(
                CONFIG.API_BASE +
                "/hotels/regions?destination=" +
                encodeURIComponent(destination) +
                "&_=" + Date.now(),
                { cache: "no-store" }
            );

            const result = await response.json();

            if (response.ok && result.success) {
                regions = [...new Set([...regions, ...(result.regions || [])])];
            } else {
                console.error("Unable to load saved regions:", result);
            }
        } catch (error) {
            console.error("Load regions error:", error);
        }

        regions.sort((a, b) => a.localeCompare(b));

        regions.forEach(region => {
            const option = document.createElement("option");
            option.value = region;
            option.textContent = region;
            regionInput.appendChild(option);
        });

        if (selectedRegion && regions.includes(selectedRegion)) {
            regionInput.value = selectedRegion;
            await loadCities();
        }

        addRegionBtn.disabled = false;
    }

    destinationInput.addEventListener("change", () => {
        loadRegions();
    });

    regionInput.addEventListener("change", () => {
        loadCities();
    });

    addRegionBtn.addEventListener("click", async () => {
        const destination = destinationInput.value.trim();

        if (!destination) {
            alert("Please enter a destination first.");
            return;
        }

        const region = prompt("Enter new region name:");

        if (region === null || !region.trim()) return;

        const normalizedRegion = region.trim();

        addRegionBtn.disabled = true;
        addRegionBtn.textContent = "Saving Region...";

        try {
            const response = await fetch(CONFIG.API_BASE + "/hotels/regions", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    "Authorization": `Bearer ${localStorage.getItem("token")}`
                },
                body: JSON.stringify({
                    destination,
                    region: normalizedRegion
                })
            });

            const result = await response.json();

            if (response.status === 409) {
                await loadRegions(normalizedRegion);
                alert(result.message || "This region already exists.");
                return;
            }

            if (!response.ok || !result.success) {
                alert(result.message || "Failed to save region.");
                return;
            }

            await loadRegions(result.region || normalizedRegion);
            alert("Region added successfully.");
        } catch (error) {
            console.error("Add region error:", error);
            alert("Unable to save region. Please check the server.");
        } finally {
            addRegionBtn.disabled = false;
            addRegionBtn.innerHTML = '<i class="fa-solid fa-plus"></i> Add Region';
        }
    });

    addCityBtn.addEventListener("click", async () => {
        const destination = destinationInput.value.trim();
        const region = regionInput.value;

        if (!destination || !region) {
            alert("Please select destination and region first.");
            return;
        }

        const city = prompt(`Enter new city for ${region}:`);

        if (city === null || !city.trim()) return;

        const normalizedCity = city.trim();

        addCityBtn.disabled = true;
        addCityBtn.textContent = "Saving City...";

        try {
            const response = await fetch(CONFIG.API_BASE + "/hotels/cities", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    "Authorization": `Bearer ${localStorage.getItem("token")}`
                },
                body: JSON.stringify({
                    destination,
                    region,
                    city: normalizedCity
                })
            });

            const result = await response.json();

            if (!response.ok || !result.success) {
                alert(result.message || "Failed to save city.");
                return;
            }

            await loadCities(result.city || normalizedCity);
            alert("City added successfully.");
        } catch (error) {
            console.error("Add city error:", error);
            alert("Unable to save city. Please check the server.");
        } finally {
            addCityBtn.disabled = false;
            addCityBtn.innerHTML = '<i class="fa-solid fa-plus"></i> Add City';
        }
    });

    loadRegions();
}


setupHotelLocationDropdowns();

// INDIA ONLY - CHILD WITH BED FIELD
function toggleIndiaChildWithBedField() {

    const destination = document
        .getElementById("hotelDestinationInput")
        .value.trim().toLowerCase();

    const group = document
        .getElementById("hotelChildWithBedGroup");

    const input = document
        .getElementById("hotelChildWithBedInput");

    if (!group || !input) return;

    const isIndia = destination === "india";

    group.style.display = isIndia ? "" : "none";
    input.disabled = !isIndia;
}

document.getElementById("hotelDestinationInput")
    .addEventListener("change", toggleIndiaChildWithBedField);

document.getElementById("hotelDestinationInput")
    .addEventListener("input", toggleIndiaChildWithBedField);

document.getElementById("btnAddHotel")
    .addEventListener("click", toggleIndiaChildWithBedField);

toggleIndiaChildWithBedField();
// =========================================
// SAVE NEW HOTEL
// =========================================

document.getElementById("saveHotelBtn").addEventListener("click", async () => {

    const saveBtn = document.getElementById("saveHotelBtn");

    const hotelName =
        document.getElementById("hotelNameInput").value.trim();

    const destination =
        document.getElementById("hotelDestinationInput").value.trim();

    const region =
        document.getElementById("hotelRegionInput").value.trim();

    const city =
        document.getElementById("hotelCityInput").value.trim();

    const category =
        document.getElementById("hotelCategoryInput").value.trim();

    const currency =
        document.getElementById("hotelCurrencyInput").value.trim();
    const roomType =
        document.getElementById("hotelRoomTypeInput").value.trim();

    const mealPlan =
        document.getElementById("hotelMealPlanInput").value.trim();

    const rate2D1N =
        Number(document.getElementById("hotelRate2D1NInput").value) || 0;

    const extraBed =
        Number(document.getElementById("hotelExtraBedInput").value) || 0;

    const childNoBed =
        Number(document.getElementById("hotelChildNoBedInput").value) || 0;
    const childWithBed =
        Number(document.getElementById("hotelChildWithBedInput").value) || 0;

    let pricingUnit =
        document.getElementById("hotelPricingUnitInput").value.trim().toLowerCase();

    if (
        pricingUnit === "" ||
        pricingUnit === "0"
    ) {
        pricingUnit = "perRoom";
    }
    else if (
        pricingUnit === "per room / night" ||
        pricingUnit === "per room/night" ||
        pricingUnit === "per night"
    ) {
        pricingUnit = "perNight";
    }
    else if (
        pricingUnit === "per room"
    ) {
        pricingUnit = "perRoom";
    }
    else {
        alert("Pricing Unit must be: Per Room or Per Room / Night");
        document.getElementById("hotelPricingUnitInput").focus();
        return;
    }

    const note =
        document.getElementById("hotelNoteInput").value.trim();


    // =========================================
    // VALIDATION
    // =========================================

    if (!hotelName) {

        alert("Please enter hotel name");

        document.getElementById("hotelNameInput").focus();

        return;
    }


    if (!city) {

        alert("Please enter city");

        document.getElementById("hotelCityInput").focus();

        return;
    }
    if (!roomType) {

        alert("Please enter room type");

        document.getElementById("hotelRoomTypeInput").focus();

        return;
    }


    // =========================================
    // PREVENT DOUBLE CLICK
    // =========================================

    saveBtn.disabled = true;

    saveBtn.innerHTML = `
        <i class="fa-solid fa-spinner fa-spin"></i>
        Saving...
    `;


    try {

        const response = await fetch(
            CONFIG.API_BASE + "/hotels",
            {
                method: "POST",

                headers: {
                    "Content-Type": "application/json",
                    "Authorization": `Bearer ${localStorage.getItem("token")}`
                },

                body: JSON.stringify({

                    hotelName,
                    destination,
                    region,
                    city,
                    category,
                    currency,
                    pricingUnit,
                    note,

                    roomType,
                    mealPlan,
                    rate2D1N,
                    extraBed,
                    childNoBed,
                    ...(destination.toLowerCase() === "india"
                        ? { childWithBed }
                        : {})

                })
            }
        );


        const result = await response.json();


        console.log("ADD HOTEL RESULT:", result);


        // =========================================
        // API ERROR
        // =========================================

        if (!response.ok || !result.success) {

            alert(
                result.message ||
                "Failed to add hotel"
            );

            return;
        }


        // =========================================
        // SUCCESS
        // =========================================

        alert("Hotel added successfully");


        // Close modal
        hotelModal.classList.remove("open");


        // Clear form
        document.getElementById("hotelNameInput").value = "";
        document.getElementById("hotelRegionInput").value = "";
        document.getElementById("hotelCityInput").value = "";
        document.getElementById("hotelCategoryInput").value = "";
        document.getElementById("hotelCurrencyInput").value = "";
        document.getElementById("hotelRoomTypeInput").value = "";
        document.getElementById("hotelMealPlanInput").value = "CP";
        document.getElementById("hotelRate2D1NInput").value = "0";
        document.getElementById("hotelExtraBedInput").value = "0";
        document.getElementById("hotelChildNoBedInput").value = "0";
        document.getElementById("hotelPricingUnitInput").value = "";
        document.getElementById("hotelNoteInput").value = "";


        // =========================================
        // RELOAD HOTELS
        // =========================================

        await loadHotels(true);


    } catch (error) {

        console.error("ADD HOTEL ERROR:", error);

        alert(
            "Unable to add hotel. Please check server."
        );


    } finally {

        saveBtn.disabled = false;

        saveBtn.innerHTML = `
            <i class="fa-solid fa-floppy-disk"></i>
            Save Hotel
        `;

    }

});
hotelModal.addEventListener("click", (e) => {
    if (e.target === hotelModal) {
        hotelModal.classList.remove("open");
    }
});

async function restoreHotelRoom(id) {

    if (!id) {
        alert("Hotel / Room ID not found");
        return;
    }

    const confirmRestore = confirm(
        "Are you sure you want to restore this room?"
    );

    if (!confirmRestore) {
        return;
    }

    try {

        const res = await fetch(
            CONFIG.API_BASE + "/hotels/" + id + "/restore",
            {
                method: "PATCH",
                headers: {
                    "Authorization": `Bearer ${localStorage.getItem("token")}`
                }
            }
        );

        const result = await res.json();

        console.log("RESTORE RESULT:", result);

        if (!result.success) {
            alert(result.message || "Failed to restore room");
            return;
        }

        alert("Room restored successfully");

        await loadHotels();

    } catch (error) {

        console.error("Restore room error:", error);

        alert("Unable to restore room");

    }
}
document.getElementById("btnRestoreHotel").addEventListener("click", async () => {

    try {

        const res = await fetch(
            CONFIG.API_BASE + "/hotels/inactive"
        );

        const result = await res.json();

        console.log("INACTIVE HOTELS:", result);

        if (!result.success) {
            alert("Unable to load deleted rooms");
            return;
        }

        if (!result.hotels.length) {
            alert("No deleted hotel / room found.");
            return;
        }

        let html = "";

        result.hotels.forEach(hotel => {

            html += `
                <div class="restoreItem">

                    <div>
                        <strong>${hotel.hotelName}</strong>

                        <div>
                            ${hotel.city} •
                            ${hotel.roomType} •
                            ${hotel.mealPlan}
                        </div>
                    </div>

                    <button
                        class="restoreOneBtn"
                        onclick="restoreHotelRoom('${hotel._id}')">

                        <i class="fa-solid fa-rotate-left"></i>
                        Restore

                    </button>

                </div>
            `;

        });

        const modal = document.createElement("div");

        modal.className = "restoreModalOverlay";

        modal.innerHTML = `
            <div class="restoreModal">

                <div class="restoreModalHeader">

                    <h2>Deleted Hotels / Rooms</h2>

                    <button
                        class="restoreCloseBtn"
                        onclick="this.closest('.restoreModalOverlay').remove()">

                        <i class="fa-solid fa-xmark"></i>

                    </button>

                </div>

                <div class="restoreList">

                    ${html}

                </div>

            </div>
        `;

        document.body.appendChild(modal);

    } catch (error) {

        console.error("Load inactive hotels error:", error);

        alert("Unable to load deleted rooms");

    }

});
function openEditRoomModal(room) {

    const modal = document.createElement("div");

    modal.className = "editModalOverlay";

    modal.innerHTML = `
        <div class="editModal">

            <div class="editModalHeader">
                <h2>Edit Hotel / Room</h2>

                <button
                    class="editCloseBtn"
                    onclick="this.closest('.editModalOverlay').remove()">
                    <i class="fa-solid fa-xmark"></i>
                </button>
            </div>

            <div class="editForm">

                <div class="formGroup">
                    <label>Hotel Name</label>
                    <input
                        id="editHotelName"
                        type="text"
                        value="${room.hotelName || ""}">
                </div>

                <div class="formGroup">
                    <label>Room Type</label>
                    <input
                        id="editRoomType"
                        type="text"
                        value="${room.roomType || ""}">
                </div>

                <div class="formGroup">
                    <label>Meal Plan</label>
                    <input
                        id="editMealPlan"
                        type="text"
                        value="${room.mealPlan || ""}">
                </div>

                <div class="formGroup">
                    <label>2D1N Rate</label>
                    <input
                        id="editRate2D1N"
                        type="number"
                        min="0"
                        value="${room.rate2D1N ?? 0}">
                </div>

                <div class="formGroup">
                    <label>3D2N Rate</label>
                    <input
                        id="editRate3D2N"
                        type="number"
                        min="0"
                        value="${room.rate3D2N ?? 0}">
                </div>

                <div class="formGroup">
                    <label>Extra Bed</label>
                    <input
                        id="editExtraBed"
                        type="number"
                        min="0"
                        value="${room.extraBed ?? 0}">
                </div>
${String(room.destination || "").trim().toLowerCase() === "india" ? `
    <div class="formGroup">
        <label>Child With Bed</label>
        <input
            id="editChildWithBed"
            type="number"
            min="0"
            value="${room.childWithBed ?? 0}">
    </div>
` : ""}
                <div class="formGroup">
                    <label>Child No Bed</label>
                    <input
                        id="editChildNoBed"
                        type="number"
                        min="0"
                        value="${room.childNoBed ?? 0}">
                </div>

                <div class="formGroup">
                    <label>Currency</label>
                    <input
                        id="editCurrency"
                        type="text"
                        value="${room.currency || "USD"}">
                </div>

                <div class="formGroup full">
                    <label>Note</label>
                    <textarea id="editNote">${room.note || ""}</textarea>
                </div>

            </div>

            <div class="editModalFooter">

                <button
                    class="cancelEditBtn"
                    onclick="this.closest('.editModalOverlay').remove()">
                    Cancel
                </button>

                <button
                    class="saveEditBtn"
                    onclick="saveEditedRoom('${room._id}')">
                    <i class="fa-solid fa-save"></i>
                    Save Changes
                </button>

            </div>

        </div>
    `;

    document.body.appendChild(modal);
}
async function saveEditedRoom(id) {

    if (!id) {
        alert("Room ID not found");
        return;
    }

    const updatedData = {

        hotelName: document.getElementById("editHotelName").value.trim(),

        roomType: document.getElementById("editRoomType").value.trim(),

        mealPlan: document.getElementById("editMealPlan").value.trim(),

        rate2D1N: Number(
            document.getElementById("editRate2D1N").value
        ) || 0,

        rate3D2N: Number(
            document.getElementById("editRate3D2N").value
        ) || 0,

        extraBed: Number(
            document.getElementById("editExtraBed").value
        ) || 0,
        ...(document.getElementById("editChildWithBed")
            ? {
                childWithBed: Math.max(
                    0,
                    Number(document.getElementById("editChildWithBed").value) || 0
                )
            }
            : {}),
        childNoBed: Number(
            document.getElementById("editChildNoBed").value
        ) || 0,

        currency: document.getElementById("editCurrency").value.trim(),

        note: document.getElementById("editNote").value.trim()

    };

    try {

        const res = await fetch(
            CONFIG.API_BASE + "/hotels/" + id,
            {
                method: "PUT",

                headers: {
                    "Content-Type": "application/json",
                    "Authorization": `Bearer ${localStorage.getItem("token")}`
                },

                body: JSON.stringify(updatedData)
            }
        );

        const result = await res.json();

        console.log("EDIT RESULT:", result);

        if (!result.success) {

            alert(
                result.message || "Failed to update hotel / room"
            );

            return;
        }

        alert("Hotel / Room updated successfully");

        document
            .querySelector(".editModalOverlay")
            ?.remove();

        // MongoDB se latest data dobara fetch
        await refreshCurrentHotelDetails();

    } catch (error) {

        console.error("Edit hotel / room error:", error);

        alert("Unable to update hotel / room");

    }

}
function openEditLandModal(service, type, pax) {

    const modal = document.createElement("div");

    modal.className = "editModalOverlay";

    // =====================================================
    // LOCAL SERVICE
    // Adult + Child pricing
    // =====================================================

    if (type === "Local Service") {

        modal.innerHTML = `
            <div class="editModal">

                <div class="editModalHeader">

                    <h2>Edit Local Service</h2>

                    <button
                        class="editCloseBtn"
                        type="button"
                        onclick="this.closest('.editModalOverlay').remove()">
                        <i class="fa-solid fa-xmark"></i>
                    </button>

                </div>


                <div class="editForm">

                    <div class="formGroup">

                        <label>Service Name</label>

<textarea
    id="editLandServiceName"
    rows="6">${String(service.name || "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")}</textarea>

                    </div>


                    <div class="formGroup">

                        <label>Adult Rate</label>

                        <input
                            id="editLandAdult"
                            type="number"
                            min="0"
                            value="${Number(service.adult) || 0}">

                    </div>


                    <div class="formGroup">

                        <label>Child Rate</label>

                        <input
                            id="editLandChild"
                            type="number"
                            min="0"
                            value="${Number(service.child) || 0}">

                    </div>

                </div>


                <div class="editModalFooter">

                    <button
                        class="cancelEditBtn"
                        type="button"
                        onclick="this.closest('.editModalOverlay').remove()">

                        Cancel

                    </button>


                    <button
                        class="saveEditBtn"
                        type="button"
                        id="saveLandServiceBtn">

                        <i class="fa-solid fa-save"></i>
                        Save Changes

                    </button>

                </div>

            </div>
        `;

        document.body.appendChild(modal);


        document
            .getElementById("saveLandServiceBtn")
            .addEventListener("click", () => {

                saveEditedLandService(
                    service._parentId,
                    type,
                    service.name,
                    null
                );

            });

        return;
    }


    // =====================================================
    // EXISTING LAND SERVICE
    // Transfer / Private Tour / SIC Tour / Meal
    // =====================================================

    modal.innerHTML = `
        <div class="editModal">

            <div class="editModalHeader">

                <h2>Edit Land Service</h2>

                <button
                    class="editCloseBtn"
                    type="button"
                    onclick="this.closest('.editModalOverlay').remove()">
                    <i class="fa-solid fa-xmark"></i>
                </button>

            </div>


            <div class="editForm">

                <div class="formGroup">

                    <label>Service Name</label>

<textarea
    id="editLandServiceName"
    rows="6">${String(service.name || "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")}</textarea>

                </div>


                <div class="formGroup">

                    <label>Vehicle</label>

                    <input
                        id="editLandVehicle"
                        type="text"
                        value="${service.vehicle || ""}">

                </div>


                <div class="formGroup">

                    <label>Pax</label>

                    <input
                        id="editLandPax"
                        type="text"
                        value="${pax || ""}">

                </div>


                <div class="formGroup">

                    <label>Price</label>

                    <input
                        id="editLandPrice"
                        type="number"
                        min="0"
                        value="${service.rates?.[pax] ?? service.price ?? 0}">

                </div>

            </div>


            <div class="editModalFooter">

                <button
                    class="cancelEditBtn"
                    type="button"
                    onclick="this.closest('.editModalOverlay').remove()">

                    Cancel

                </button>


                <button
                    class="saveEditBtn"
                    type="button"
                    id="saveLandServiceBtn">

                    <i class="fa-solid fa-save"></i>
                    Save Changes

                </button>

            </div>

        </div>
    `;

    document.body.appendChild(modal);


    document
        .getElementById("saveLandServiceBtn")
        .addEventListener("click", () => {

            saveEditedLandService(
                service._parentId,
                type,
                service.name,
                pax
            );

        });

}
/* =========================================================
   RELOAD LAND TREE WITHOUT RESETTING LEFT SIDE
========================================================= */
async function reloadLandServicesKeepingState(
    selectedServiceName = "",
    regionId = "",
    serviceType = ""
) {
    const tree = document.getElementById("hotelTree");
    const scrollTop = tree.scrollTop;

    const openRegions = new Set();
    const openCategories = new Set();

    const categoryMap = {
        "Transfer": "Transfers",
        "Private Tour": "Private Tours",
        "SIC Tour": "SIC Tours",
        "Local Service": "Local Services",
        "Meal": "Meals"
    };

    // Save expanded regions and categories
    tree.querySelectorAll(".treeRegion").forEach(region => {

        const name = region.querySelector(
            ".regionHeader"
        )?.textContent.trim();

        const body = region.querySelector(".treeBody");

        if (body?.classList.contains("open")) {
            openRegions.add(name);
        }

        region.querySelectorAll(".landCategoryHeader")
            .forEach(header => {

                if (header.getAttribute("aria-expanded") === "true") {
                    openCategories.add(
                        name + "|" + header.textContent.trim()
                    );
                }
            });
    });

    // Fetch latest data
    await loadLandServices();

    let selectedItem = null;

    const selectedRegion = window.landData?.find(
        region => String(region._id) === String(regionId)
    );

    tree.querySelectorAll(".treeRegion").forEach(region => {

        const header = region.querySelector(".regionHeader");
        const name = header?.textContent.trim();
        const body = region.querySelector(".treeBody");

        if (openRegions.has(name)) {
            body?.classList.add("open");
            header?.querySelector(".arrow")
                ?.classList.add("rotate");
        }

        region.querySelectorAll(".landCategoryHeader")
            .forEach(category => {

                const categoryName = category.textContent.trim();

                if (openCategories.has(name + "|" + categoryName)) {
                    if (category.nextElementSibling?.hidden) {
                        category.click();
                    }
                }

                if (
                    selectedRegion &&
                    name === selectedRegion.region &&
                    categoryName === categoryMap[serviceType]
                ) {
                    const items = category.nextElementSibling
                        ?.querySelectorAll(".hotelItem");

                    selectedItem = Array.from(items || []).find(
                        item => item.querySelector("span")
                            ?.textContent.trim() === selectedServiceName
                    ) || selectedItem;
                }
            });
    });

    // Automatically refresh selected service details
    if (selectedItem) {
        selectedItem.click();
    }

    // Restore scroll position
    tree.scrollTop = scrollTop;
}
async function saveEditedLandService(
    id,
    type,
    oldServiceName,
    oldPax
) {

    // =====================================================
    // COMMON
    // =====================================================

    const serviceName =
        document.getElementById("editLandServiceName")
            ?.value
            .trim() || "";


    if (!id) {

        alert("Land service ID not found");

        return;

    }


    // =====================================================
    // LOCAL SERVICE
    // Adult + Child
    // =====================================================

    if (type === "Local Service") {

        const adult =
            document.getElementById("editLandAdult")
                ?.value;


        const child =
            document.getElementById("editLandChild")
                ?.value;


        console.log(
            "SAVE LOCAL SERVICE:",
            {
                id,
                type,
                oldServiceName,
                serviceName,
                adult,
                child
            }
        );


        try {

            const res = await fetch(

                CONFIG.API_BASE +
                "/land-services/" +
                id,

                {

                    method: "PUT",

                    headers: {

                        "Content-Type":
                            "application/json"

                    },

                    body: JSON.stringify({

                        type: type,

                        serviceName:
                            serviceName,

                        oldServiceName:
                            oldServiceName,

                        adult:
                            Number(adult) || 0,

                        child:
                            Number(child) || 0

                    })

                }

            );


            const result =
                await res.json();


            console.log(
                "LOCAL SERVICE EDIT RESULT:",
                result
            );


            if (!res.ok || !result.success) {

                alert(
                    result.message ||
                    "Failed to update local service"
                );

                return;

            }


            // Close modal
            document
                .querySelector(".editModalOverlay")
                ?.remove();


            // Reload data without resetting left side
            await reloadLandServicesKeepingState(
                serviceName,
                id,
                type
            );

            // Refresh selected Local Service details
            const updatedRegion = result.data;

            const updatedService = updatedRegion?.localServices?.find(
                item => item.name === serviceName
            );

            if (updatedService) {
                showLandDetails(
                    {
                        ...updatedService,
                        _parentId: id
                    },
                    type
                );
            }


            alert(
                "Local service updated successfully"
            );


        } catch (error) {

            console.error(
                "SAVE LOCAL SERVICE ERROR:",
                error
            );


            alert(
                "Unable to update local service"
            );

        }


        return;
    }


    // =====================================================
    // EXISTING LAND SERVICE
    // Transfer / Private / SIC / Meal
    // =====================================================

    const vehicle =
        document.getElementById("editLandVehicle")
            ?.value
            .trim() || "";


    const pax =
        document.getElementById("editLandPax")
            ?.value
            .trim() || "";


    const price =
        document.getElementById("editLandPrice")
            ?.value || 0;


    console.log(
        "SAVE LAND SERVICE:",
        {

            id,

            type,

            oldServiceName,

            serviceName,

            vehicle,

            oldPax,

            pax,

            price

        }
    );


    try {

        const res = await fetch(

            CONFIG.API_BASE +
            "/land-services/" +
            id,

            {

                method: "PUT",

                headers: {

                    "Content-Type":
                        "application/json"

                },

                body: JSON.stringify({

                    type: type,

                    serviceName:
                        serviceName,

                    oldServiceName:
                        oldServiceName,

                    vehicle:
                        vehicle,

                    oldPax:
                        oldPax,

                    pax:
                        pax,

                    price:
                        price

                })

            }

        );


        const result =
            await res.json();


        console.log(
            "LAND EDIT RESULT:",
            result
        );


        if (!res.ok || !result.success) {

            alert(
                result.message ||
                "Failed to update land service"
            );

            return;

        }


        // Close edit modal
        document
            .querySelector(".editModalOverlay")
            ?.remove();


        // Reload existing land data without resetting left side
        await reloadLandServicesKeepingState(
            serviceName,
            id,
            type
        );


        alert(
            "Land service updated successfully"
        );


    } catch (error) {

        console.error(
            "SAVE LAND SERVICE ERROR:",
            error
        );


        alert(
            "Unable to update land service"
        );

    }

}
// ==========================================
// DESTINATION-WISE MARGIN SETTINGS
// ==========================================

const marginBtn = document.getElementById("marginBtn");
const marginModal = document.getElementById("marginModal");
const closeMarginModal = document.getElementById("closeMarginModal");
const cancelMarginBtn = document.getElementById("cancelMarginBtn");
const saveMarginBtn = document.getElementById("saveMarginBtn");

const marginDestinationSelect = document.getElementById("marginDestinationSelect");
const marginCurrencyInput = document.getElementById("marginCurrencyInput");
const universalMarginInput = document.getElementById("universalMarginInput");
const marginCurrencySymbol = document.getElementById("marginCurrencySymbol");

let destinationMargins = [];
let currentMarginSettings = null;

const marginCurrencySymbols = {
    INR: "₹",
    USD: "$",
    EUR: "€",
    GBP: "£",
    VND: "₫",
    THB: "฿",
    SGD: "S$",
    MYR: "RM",
    IDR: "Rp",
    AED: "د.إ",
    AUD: "A$",
    CAD: "C$"
};

function updateMarginFields() {
    const selectedDestination = marginDestinationSelect.value;

    const destinationMargin = destinationMargins.find(
        item => item.destination.toLowerCase() === selectedDestination.toLowerCase()
    );

    if (!destinationMargin) {
        marginCurrencyInput.value = "";
        marginCurrencySymbol.textContent = "";
        universalMarginInput.value = "";
        return;
    }

    marginCurrencyInput.value = destinationMargin.currency;

    marginCurrencySymbol.textContent =
        marginCurrencySymbols[destinationMargin.currency] ||
        destinationMargin.currency + " ";

    universalMarginInput.value = Number(destinationMargin.marginPerPerson || 0);
}

async function loadDestinationMarginSettings() {
    const response = await fetch(CONFIG.API_BASE + "/settings");
    const result = await response.json();

    if (!response.ok || !result.success) {
        throw new Error(result.message || "Unable to load margin settings.");
    }

    currentMarginSettings = result.settings;
    destinationMargins = Array.isArray(result.settings?.destinationMargins)
        ? result.settings.destinationMargins.filter(item => item.isActive !== false)
        : [];

    marginDestinationSelect.innerHTML = "";

    if (destinationMargins.length === 0) {
        marginDestinationSelect.innerHTML =
            '<option value="">No destinations configured</option>';

        marginCurrencyInput.value = "";
        marginCurrencySymbol.textContent = "";
        universalMarginInput.value = "";

        return;
    }

    destinationMargins.forEach(item => {
        const option = document.createElement("option");
        option.value = item.destination;
        option.textContent = item.destination;
        marginDestinationSelect.appendChild(option);
    });

    const previousDestination = marginDestinationSelect.value;

    if (previousDestination) {
        marginDestinationSelect.value = previousDestination;
    }

    updateMarginFields();
}

if (marginDestinationSelect) {
    marginDestinationSelect.addEventListener("change", updateMarginFields);
}

if (marginBtn) {
    marginBtn.addEventListener("click", async () => {
        try {
            await loadDestinationMarginSettings();
            marginModal.style.display = "flex";
        } catch (error) {
            console.error("LOAD MARGIN SETTINGS ERROR:", error);
            alert(error.message || "Unable to load margin settings.");
        }
    });
}

function closeDestinationMarginModal() {
    marginModal.style.display = "none";
}

if (closeMarginModal) {
    closeMarginModal.addEventListener("click", closeDestinationMarginModal);
}

if (cancelMarginBtn) {
    cancelMarginBtn.addEventListener("click", closeDestinationMarginModal);
}

if (saveMarginBtn) {
    saveMarginBtn.addEventListener("click", async () => {
        const selectedDestination = marginDestinationSelect.value;
        const margin = Number(universalMarginInput.value);

        if (!selectedDestination) {
            alert("Please select a destination.");
            return;
        }

        if (universalMarginInput.value.trim() === "" || !Number.isFinite(margin) || margin < 0) {
            alert("Please enter a valid non-negative margin.");
            return;
        }

        const selectedConfig = destinationMargins.find(
            item => item.destination.toLowerCase() === selectedDestination.toLowerCase()
        );

        if (!selectedConfig) {
            alert("Selected destination was not found.");
            return;
        }

        const updatedMargins = (currentMarginSettings.destinationMargins || []).map(item => {
            if (item.destination.toLowerCase() === selectedDestination.toLowerCase()) {
                return {
                    ...item,
                    marginPerPerson: margin
                };
            }

            return item;
        });

        try {
            saveMarginBtn.disabled = true;

            const response = await fetch(CONFIG.API_BASE + "/settings", {
                method: "PUT",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    universalMargin: currentMarginSettings.universalMargin,
                    destinationMargins: updatedMargins
                })
            });

            const result = await response.json();

            if (!response.ok || !result.success) {
                throw new Error(result.message || "Unable to save margin.");
            }

            currentMarginSettings = result.settings;
            destinationMargins = Array.isArray(result.settings?.destinationMargins)
                ? result.settings.destinationMargins.filter(item => item.isActive !== false)
                : [];

            updateMarginFields();

            window.destinationMargins = destinationMargins;

            marginModal.style.display = "none";

            alert("Margin saved successfully for " + selectedDestination + ".");
        } catch (error) {
            console.error("SAVE MARGIN SETTINGS ERROR:", error);
            alert(error.message || "Unable to save margin.");
        } finally {
            saveMarginBtn.disabled = false;
        }
    });
}
// ==========================================
// ADD ROOM TYPE TO EXISTING HOTEL
// ==========================================

function openAddRoomTypeModal() {

    if (!currentSelectedHotel) {

        alert("Please select a hotel first.");

        return;
    }

    // Prevent duplicate modal
    document
        .querySelector(".addRoomModalOverlay")
        ?.remove();

    const hotel = currentSelectedHotel;

    const modal = document.createElement("div");

    modal.className = "addRoomModalOverlay";

    modal.innerHTML = `

        <div class="addRoomModal">

            <div class="addRoomModalHeader">

                <div>
                    <h2>Add Room Type</h2>

                    <p>
                        ${hotel.hotelName}
                    </p>
                </div>

                <button
                    type="button"
                    class="addRoomCloseBtn"
                    onclick="this.closest('.addRoomModalOverlay').remove()">

                    <i class="fa-solid fa-xmark"></i>

                </button>

            </div>


            <div class="addRoomForm">

                <div class="roomFormGroup">

                    <label>Room Type</label>

                    <input
                        id="newRoomType"
                        type="text"
                        placeholder="e.g. Superior"
                        autocomplete="off">

                </div>


                <div class="roomFormGroup">

                    <label>Meal Plan</label>

                    <input
                        id="newRoomMealPlan"
                        type="text"
                        value="CP"
                        placeholder="e.g. CP">

                </div>


                <div class="roomFormGroup">

                    <label>2D1N Rate</label>

                    <input
                        id="newRoomRate2D1N"
                        type="number"
                        min="0"
                        value="0">

                </div>


                <div class="roomFormGroup">

                    <label>3D2N Rate</label>

                    <input
                        id="newRoomRate3D2N"
                        type="number"
                        min="0"
                        value="0">

                </div>


                <div class="roomFormGroup">

                    <label>Extra Bed</label>

                    <input
                        id="newRoomExtraBed"
                        type="number"
                        min="0"
                        value="0">

                </div>

${String(currentSelectedHotel.destination || "").trim().toLowerCase() === "india" ? `
    <div class="roomFormGroup">
        <label>Child With Bed</label>
        <input
            id="newRoomChildWithBed"
            type="number"
            min="0"
            value="0">
    </div>
` : ""}
                <div class="roomFormGroup">

                    <label>Child No Bed</label>

                    <input
                        id="newRoomChildNoBed"
                        type="number"
                        min="0"
                        value="0">

                </div>

            </div>


            <div class="addRoomModalFooter">

                <button
                    type="button"
                    class="cancelRoomBtn"
                    onclick="this.closest('.addRoomModalOverlay').remove()">

                    Cancel

                </button>


                <button
                    type="button"
                    class="saveRoomBtn"
                    id="saveNewRoomBtn">

                    <i class="fa-solid fa-floppy-disk"></i>
                    Save Room

                </button>

            </div>

        </div>

    `;

    document.body.appendChild(modal);


    // Focus room type
    document
        .getElementById("newRoomType")
        .focus();


    document
        .getElementById("saveNewRoomBtn")
        .addEventListener(
            "click",
            saveNewRoomType
        );


    // Close when clicking outside
    modal.addEventListener("click", (e) => {

        if (e.target === modal) {

            modal.remove();

        }

    });

}


// ==========================================
// SAVE NEW ROOM TYPE
// ==========================================

async function saveNewRoomType() {

    if (!currentSelectedHotel) {

        alert("Hotel not selected.");

        return;
    }


    const hotel = currentSelectedHotel;


    const roomType =
        document
            .getElementById("newRoomType")
            ?.value
            .trim();


    const mealPlan =
        document
            .getElementById("newRoomMealPlan")
            ?.value
            .trim() || "CP";


    const rate2D1N =
        Number(
            document
                .getElementById("newRoomRate2D1N")
                ?.value
        ) || 0;


    const rate3D2N =
        Number(
            document
                .getElementById("newRoomRate3D2N")
                ?.value
        ) || 0;


    const extraBed =
        Number(
            document
                .getElementById("newRoomExtraBed")
                ?.value
        ) || 0;


    const childNoBed =
        Number(
            document
                .getElementById("newRoomChildNoBed")
                ?.value
        ) || 0;


    // =========================================
    // VALIDATION
    // =========================================

    if (!roomType) {

        alert("Please enter room type.");

        document
            .getElementById("newRoomType")
            .focus();

        return;
    }


    const saveBtn =
        document.getElementById("saveNewRoomBtn");


    saveBtn.disabled = true;

    saveBtn.innerHTML = `
        <i class="fa-solid fa-spinner fa-spin"></i>
        Saving...
    `;


    try {

        // IMPORTANT:
        // Existing hotel information is automatically
        // copied from currently selected hotel.

        const roomData = {

            hotelName: hotel.hotelName,

            destination: hotel.destination,

            region: hotel.region,

            city: hotel.city,

            category: hotel.category,

            currency: hotel.currency,

            pricingUnit: hotel.pricingUnit,

            note: hotel.note || "",

            roomType: roomType,

            mealPlan: mealPlan,

            rate2D1N: rate2D1N,

            rate3D2N: rate3D2N,

            extraBed: extraBed,

            ...(document.getElementById("newRoomChildWithBed")
                ? {
                    childWithBed: Math.max(
                        0,
                        Number(document.getElementById("newRoomChildWithBed").value) || 0
                    )
                }
                : {}),

            childNoBed: childNoBed

        };


        console.log(
            "ADDING ROOM TO EXISTING HOTEL:",
            roomData
        );


        const response =
            await fetch(
                CONFIG.API_BASE + "/hotels",
                {

                    method: "POST",

                    headers: {
                        "Content-Type": "application/json",
                        "Authorization": `Bearer ${localStorage.getItem("token")}`
                    },

                    body:
                        JSON.stringify(roomData)

                }
            );


        const result =
            await response.json();


        console.log(
            "ADD ROOM RESULT:",
            result
        );


        if (
            !response.ok ||
            !result.success
        ) {

            alert(
                result.message ||
                "Failed to add room."
            );

            return;
        }


        alert(
            "Room type added successfully."
        );


        // Close modal
        document
            .querySelector(".addRoomModalOverlay")
            ?.remove();


        // =========================================
        // RELOAD HOTELS
        // =========================================

        await refreshCurrentHotelDetails();



    } catch (error) {

        console.error(
            "ADD ROOM ERROR:",
            error
        );

        alert(
            "Unable to add room. Please check server."
        );


    } finally {

        const btn =
            document.getElementById(
                "saveNewRoomBtn"
            );

        if (btn) {

            btn.disabled = false;

            btn.innerHTML = `
                <i class="fa-solid fa-floppy-disk"></i>
                Save Room
            `;

        }

    }

}
async function refreshCurrentHotelDetails() {

    if (!currentSelectedHotel) return;

    try {

        // =========================================
        // GET CURRENT HOTEL DESTINATION
        // =========================================

        const destination =
            currentSelectedHotel.destination ||
            "Vietnam";


        // =========================================
        // FETCH CORRECT DESTINATION
        // =========================================

        const res = await fetch(
            CONFIG.API_BASE +
            "/hotels?destination=" +
            encodeURIComponent(destination)
        );

        const result = await res.json();

        if (!result.success) {
            console.error(
                "REFRESH HOTEL DETAILS FAILED:",
                result
            );
            return;
        }


        // =========================================
        // GET LATEST HOTELS
        // =========================================

        const latestHotels =
            result.hotels ||
            result.data ||
            [];


        // =========================================
        // CURRENT HOTEL DETAILS
        // =========================================

        const hotelName =
            currentSelectedHotel.hotelName;

        const city =
            currentSelectedHotel.city;

        const region =
            currentSelectedHotel.region ||
            currentSelectedHotel.destination ||
            destination;


        // =========================================
        // FIND ALL ROOMS OF CURRENT HOTEL
        // =========================================

        const latestRooms =
            latestHotels.filter(hotel =>

                hotel.hotelName === hotelName &&

                hotel.city === city &&

                (
                    hotel.region ||
                    hotel.destination ||
                    destination
                ) === region

            );


        // =========================================
        // UPDATE LOCAL HOTEL DATA
        // =========================================

        if (!hotelData[region]) {
            hotelData[region] = {};
        }

        if (!hotelData[region][city]) {
            hotelData[region][city] = [];
        }


        // Remove old data of this hotel

        hotelData[region][city] =
            hotelData[region][city].filter(
                hotel =>
                    hotel.hotelName !== hotelName
            );


        // Add latest data

        hotelData[region][city].push(
            ...latestRooms
        );


        // =========================================
        // UPDATE CURRENT SELECTED HOTEL
        // =========================================

        if (latestRooms.length > 0) {

            currentSelectedHotel =
                latestRooms[0];

        }


        // =========================================
        // UPDATE RIGHT SIDE ONLY
        // =========================================

        showHotelDetails(
            currentSelectedHotel
        );


    } catch (error) {

        console.error(
            "Refresh current hotel error:",
            error
        );

    }

}

// =====================================================
// ADD LAND SERVICE MODAL
// =====================================================

const addLandServiceModal = document.getElementById(
    "landServiceModal"
);

const btnAddNewLandService = document.getElementById(
    "btnAddService"
);

const closeNewLandServiceModal = document.getElementById(
    "closeLandServiceModal"
);

const cancelNewLandServiceBtn = document.getElementById(
    "cancelLandServiceBtn"
);


// =====================================================
// OPEN LAND SERVICE MODAL
// =====================================================


btnAddNewLandService.addEventListener("click", async () => {

    addLandServiceModal.classList.add("open");

    await loadAddServiceRegions();

});



// =====================================================
// CLOSE LAND SERVICE MODAL
// =====================================================

closeNewLandServiceModal.addEventListener("click", () => {

    addLandServiceModal.classList.remove("open");

});


// =====================================================
// CANCEL LAND SERVICE MODAL
// =====================================================

cancelNewLandServiceBtn.addEventListener("click", () => {

    addLandServiceModal.classList.remove("open");

});


// =====================================================
// CLOSE ON OUTSIDE CLICK
// =====================================================

addLandServiceModal.addEventListener("click", (e) => {

    if (e.target === addLandServiceModal) {

        addLandServiceModal.classList.remove("open");

    }

});

// =====================================================
// LOAD EXISTING LAND SERVICE REGIONS
// =====================================================

async function loadAddServiceRegions() {

    const regionSelect = document.getElementById(
        "landServiceRegionInput"
    );

    const saveButton = document.getElementById(
        "saveLandServiceNewBtn"
    );

    saveButton.disabled = true;

    regionSelect.disabled = true;

    regionSelect.innerHTML =
        '<option value="">Loading Regions...</option>';

    try {

        const response = await fetch(
            CONFIG.API_BASE + "/master-data/land-services",
            {
                headers: {
                    "Authorization":
                        `Bearer ${localStorage.getItem("token")}`
                }
            }
        );

        const result = await response.json();

        if (
            !response.ok ||
            !result.success ||
            !Array.isArray(result.data)
        ) {

            throw new Error(
                "Unable to load land service regions"
            );

        }

        regionSelect.innerHTML =
            '<option value="">Select Region</option>';

        result.data.forEach(item => {

            if (!item._id || !item.region) return;

            const option = document.createElement("option");

            option.value = item._id;

            option.textContent = item.region;

            regionSelect.appendChild(option);

        });

        if (regionSelect.options.length === 1) {

            regionSelect.options[0].textContent =
                "No Regions Found";

        }

    } catch (error) {

        console.error(
            "LOAD LAND SERVICE REGIONS ERROR:",
            error
        );

        regionSelect.innerHTML =
            '<option value="">Unable to load regions</option>';

    } finally {

        regionSelect.disabled =
            regionSelect.options.length <= 1;

    }

}

// =====================================================
// ADD LAND SERVICE - DYNAMIC FIELDS
// =====================================================

const newLandServiceTypeInput = document.getElementById(
    "landServiceTypeInput"
);

const newLandServiceFields = document.getElementById(
    "landServiceDynamicFields"
);


// SERVICE TYPE CHANGE

newLandServiceTypeInput.addEventListener("change", () => {

    renderNewLandServiceFields();

});


// =====================================================
// RENDER DYNAMIC FIELDS
// =====================================================

function renderNewLandServiceFields() {

    const type = newLandServiceTypeInput.value;

    newLandServiceFields.innerHTML = "";

    if (!type) return;


    // =============================================
    // LOCAL SERVICE - ADULT / CHILD
    // =============================================

    if (type === "Local Service") {

        newLandServiceFields.innerHTML = `

            <div class="formGrid">

                <div class="formGroup">

                    <label>Adult Rate (USD)</label>

                    <input
                        id="newLandAdultRate"
                        type="number"
                        min="0"
                        step="0.01"
                        placeholder="Enter adult rate">

                </div>

                <div class="formGroup">

                    <label>Child Rate (USD)</label>

                    <input
                        id="newLandChildRate"
                        type="number"
                        min="0"
                        step="0.01"
                        placeholder="Enter child rate">

                </div>

            </div>

        `;

        return;

    }


    // =============================================
    // TRANSFER / PRIVATE TOUR / SIC TOUR / MEAL
    // =============================================

    const showVehicle = type !== "Meal";

    newLandServiceFields.innerHTML = `

        <div class="formGrid">

            ${showVehicle ? `

                <div class="formGroup">

                    <label>Vehicle</label>

                    <input
                        id="newLandVehicle"
                        type="text"
                        placeholder="Car / Van / Coach">

                </div>

                <div class="formGroup">

                    <label>Guide</label>

                    <select id="newLandGuide">

                        <option value="false">
                            Not Included
                        </option>

                        <option value="true">
                            Included
                        </option>

                    </select>

                </div>

            ` : ""}

            <div class="formGroup"
                style="grid-column: 1 / -1;">

                <label>Pricing Type</label>

                <select id="newLandPricingType">

                    ${type !== "Transfer" ? `
                        <option value="price">
                            Fixed Price / Per Person
                        </option>
                    ` : ""}

                    <option value="rates">
                        Pax-wise Rates
                    </option>

                </select>

            </div>

        </div>

        <div id="newLandPricingFields"
            style="margin-top: 16px;">
        </div>

    `;


    document.getElementById(
        "newLandPricingType"
    ).addEventListener("change", () => {

        renderNewLandPricingFields();

    });


    renderNewLandPricingFields();

}


// =====================================================
// RENDER PRICING FIELDS
// =====================================================

function renderNewLandPricingFields() {

    const pricingType = document.getElementById(
        "newLandPricingType"
    ).value;

    const container = document.getElementById(
        "newLandPricingFields"
    );


    // FIXED PRICE

    if (pricingType === "price") {

        container.innerHTML = `

            <div class="formGroup">

                <label>Price Per Person (USD)</label>

                <input
                    id="newLandFixedPrice"
                    type="number"
                    min="0"
                    step="0.01"
                    placeholder="Enter price">

            </div>

        `;

        return;

    }


    // PAX-WISE RATES

    container.innerHTML = `

        <div class="newLandRatesHeader">

            <strong>Pax-wise Rates (USD)</strong>

            <button
                type="button"
                id="addNewLandRateBtn"
                class="blueBtn">

                <i class="fa-solid fa-plus"></i>
                Add Rate

            </button>

        </div>

        <div id="newLandRateRows"></div>

    `;


    document.getElementById(
        "addNewLandRateBtn"
    ).addEventListener("click", () => {

        addNewLandRateRow();

    });


    addNewLandRateRow();

}


// =====================================================
// ADD MULTIPLE PAX RATE ROWS
// =====================================================

function addNewLandRateRow() {

    const container = document.getElementById(
        "newLandRateRows"
    );

    const row = document.createElement("div");

    row.className = "newLandRateRow";

    row.innerHTML = `

        <div class="formGroup">

            <label>Pax</label>

            <input
                class="newLandPaxInput"
                type="number"
                min="1"
                step="1"
                placeholder="e.g. 2">

        </div>

        <div class="formGroup">

            <label>Rate (USD)</label>

            <input
                class="newLandRateInput"
                type="number"
                min="0"
                step="0.01"
                placeholder="Enter rate">

        </div>

        <button
            type="button"
            class="deleteBtn removeNewLandRateBtn"
            title="Remove rate">

            <i class="fa-solid fa-trash"></i>

        </button>

    `;


    row.querySelector(
        ".removeNewLandRateBtn"
    ).addEventListener("click", () => {

        if (container.children.length <= 1) {

            alert("At least one rate is required.");

            return;

        }

        row.remove();

    });


    container.appendChild(row);

}

// =====================================================
// ADD LAND SERVICE - SAVE TO DATABASE
// =====================================================

const newLandSaveBtn = document.getElementById(
    "saveLandServiceNewBtn"
);

const newLandRegionSelect = document.getElementById(
    "landServiceRegionInput"
);

const newLandNameInput = document.getElementById(
    "landServiceNameInput"
);

let isSavingNewLandService = false;


// =====================================================
// ENABLE SAVE BUTTON
// =====================================================

function updateNewLandSaveButton() {

    newLandSaveBtn.disabled =
        isSavingNewLandService ||
        newLandRegionSelect.disabled ||
        !newLandRegionSelect.value ||
        !newLandServiceTypeInput.value ||
        !newLandNameInput.value.trim();

}

newLandRegionSelect.addEventListener(
    "change",
    updateNewLandSaveButton
);

newLandServiceTypeInput.addEventListener(
    "change",
    updateNewLandSaveButton
);

newLandNameInput.addEventListener(
    "input",
    updateNewLandSaveButton
);


// =====================================================
// VALIDATE PRICE
// =====================================================

function readNewLandPrice(input, label) {

    if (!input || input.value.trim() === "") {

        throw new Error(
            `Please enter ${label}`
        );

    }

    const value = Number(input.value);

    if (!Number.isFinite(value) || value < 0) {

        throw new Error(
            `Invalid ${label}`
        );

    }

    return value;

}


// =====================================================
// SAVE SERVICE BUTTON
// =====================================================

newLandSaveBtn.addEventListener("click", async () => {

    if (isSavingNewLandService) return;

    const regionId = newLandRegionSelect.value;

    const type = newLandServiceTypeInput.value;

    const name = newLandNameInput.value.trim();


    // VALIDATE BASIC DETAILS

    if (!regionId || !type || !name) {

        alert(
            "Please select region, service type and enter service name."
        );

        return;

    }

    const service = {
        name: name
    };


    // =================================================
    // COLLECT SERVICE DETAILS
    // =================================================

    try {

        // VEHICLE AND GUIDE

        if (
            type === "Transfer" ||
            type === "Private Tour" ||
            type === "SIC Tour"
        ) {

            service.vehicle =
                document.getElementById(
                    "newLandVehicle"
                )?.value.trim() || "";

            service.guide =
                document.getElementById(
                    "newLandGuide"
                )?.value === "true";

        }


        // LOCAL SERVICE - ADULT / CHILD

        if (type === "Local Service") {

            service.adult = readNewLandPrice(
                document.getElementById(
                    "newLandAdultRate"
                ),
                "adult rate"
            );

            service.child = readNewLandPrice(
                document.getElementById(
                    "newLandChildRate"
                ),
                "child rate"
            );

        }


        // OTHER SERVICE TYPES

        else {

            const pricingType =
                document.getElementById(
                    "newLandPricingType"
                )?.value;


            // FIXED PRICE

            if (pricingType === "price") {

                service.price = readNewLandPrice(
                    document.getElementById(
                        "newLandFixedPrice"
                    ),
                    "service price"
                );

            }


            // PAX-WISE RATES

            else if (pricingType === "rates") {

                service.rates = {};

                const rows =
                    newLandServiceFields.querySelectorAll(
                        ".newLandRateRow"
                    );

                if (!rows.length) {

                    throw new Error(
                        "Please add at least one rate"
                    );

                }

                rows.forEach(row => {

                    const paxInput =
                        row.querySelector(
                            ".newLandPaxInput"
                        );

                    const rateInput =
                        row.querySelector(
                            ".newLandRateInput"
                        );

                    const pax = Number(
                        paxInput.value
                    );

                    if (
                        !Number.isSafeInteger(pax) ||
                        pax <= 0
                    ) {

                        throw new Error(
                            "Please enter valid pax"
                        );

                    }

                    const rate = readNewLandPrice(
                        rateInput,
                        "pax rate"
                    );

                    if (
                        Object.prototype.hasOwnProperty.call(
                            service.rates,
                            String(pax)
                        )
                    ) {

                        throw new Error(
                            `Duplicate rate for ${pax} Pax`
                        );

                    }

                    service.rates[String(pax)] = rate;

                });

            }

            else {

                throw new Error(
                    "Please select a pricing type"
                );

            }

        }

    } catch (error) {

        alert(error.message);

        return;

    }


    // =================================================
    // AUTHENTICATION
    // =================================================

    const token = localStorage.getItem("token");

    if (!token) {

        alert(
            "Session expired. Please login again."
        );

        return;

    }


    // =================================================
    // SAVE TO BACKEND
    // =================================================

    isSavingNewLandService = true;

    newLandSaveBtn.disabled = true;

    const originalButtonText =
        newLandSaveBtn.innerHTML;

    newLandSaveBtn.innerHTML = `
        <i class="fa-solid fa-spinner fa-spin"></i>
        Saving...
    `;

    let serviceSaved = false;

    try {

        const response = await fetch(

            CONFIG.API_BASE +
            "/land-services/add-service",

            {

                method: "POST",

                headers: {

                    "Content-Type": "application/json",

                    "Authorization": `Bearer ${token}`

                },

                body: JSON.stringify({

                    regionId: regionId,

                    type: type,

                    service: service

                })

            }

        );

        const result = await response.json();

        if (!response.ok || !result.success) {

            throw new Error(

                result.message ||
                "Unable to save land service"

            );

        }

        serviceSaved = true;


        // =============================================
        // CLOSE AND RESET POPUP
        // =============================================

        addLandServiceModal.classList.remove("open");

        newLandRegionSelect.value = "";

        newLandServiceTypeInput.value = "";

        newLandNameInput.value = "";

        newLandServiceFields.innerHTML = "";


        // =============================================
        // SWITCH TO LAND SERVICE TAB
        // =============================================

        document.getElementById(
            "hotelTab"
        ).classList.remove("active");

        document.getElementById(
            "landTab"
        ).classList.add("active");


        // =============================================
        // REFRESH LAND SERVICE TREE
        // =============================================

        await reloadLandServicesKeepingState();


        // SUCCESS MESSAGE

        alert(
            "Land service added successfully!"
        );


    } catch (error) {

        console.error(
            "ADD LAND SERVICE ERROR:",
            error
        );

        alert(
            serviceSaved
                ? "Service saved. Please refresh the Land Services tab."
                : error.message || "Unable to save service"
        );

    } finally {

        isSavingNewLandService = false;

        newLandSaveBtn.innerHTML =
            originalButtonText;

        updateNewLandSaveButton();

    }

});

// =====================================================
// DELETE LAND SERVICE / PAX RATE
// =====================================================

window.deleteLandService = async function (
    service,
    type,
    pax = null
) {

    if (!service?._parentId || !service?.name) {

        alert("Service details not found");
        return;

    }

    const isPaxDelete =
        pax !== null &&
        pax !== undefined &&
        pax !== "";

    const isLastRate =
        isPaxDelete &&
        Object.keys(service.rates || {}).length === 1;

    // CONFIRMATION MESSAGE

    let message;

    if (isLastRate) {

        message =
            `This is the last Pax rate.\n\n` +
            `Delete complete service "${service.name}"?`;

    } else if (isPaxDelete) {

        message =
            `Delete ${pax} Pax rate from ` +
            `"${service.name}"?`;

    } else {

        message =
            `Delete service "${service.name}"?`;

    }

    if (!confirm(message)) return;


    // AUTHENTICATION

    const token = localStorage.getItem("token");

    if (!token) {

        alert("Session expired. Please login again.");
        return;

    }


    // DELETE REQUEST

    try {

        const response = await fetch(

            CONFIG.API_BASE +
            "/land-services/delete-service/" +
            encodeURIComponent(service._parentId),

            {

                method: "DELETE",

                headers: {

                    "Content-Type": "application/json",

                    "Authorization": `Bearer ${token}`

                },

                body: JSON.stringify({

                    type: type,

                    serviceName: service.name,

                    pax: isPaxDelete ? pax : null,

                    confirmDeleteService: isLastRate || !isPaxDelete

                })

            }

        );

        const result = await response.json();

        if (!response.ok || !result.success) {

            throw new Error(
                result.message || "Unable to delete service"
            );

        }

        // REFRESH WITHOUT PAGE RELOAD

        const tree = document.getElementById("hotelTree");

        // Preserve open categories
        const openCategories = new Map();

        tree.querySelectorAll(".treeRegion").forEach(region => {

            const regionName = region
                .querySelector(".regionHeader")
                ?.textContent.trim();

            const categories = Array.from(
                region.querySelectorAll(".landCategoryHeader")
            )
                .filter(header =>
                    header.nextElementSibling?.hidden === false
                )
                .map(header => header.textContent.trim());

            openCategories.set(regionName, categories);

        });

        const scrollTop = tree.scrollTop;

        // Fetch updated land services
        await reloadLandServicesKeepingState();

        // Restore open categories
        tree.querySelectorAll(".treeRegion").forEach(region => {

            const regionName = region
                .querySelector(".regionHeader")
                ?.textContent.trim();

            const categories = openCategories.get(regionName) || [];

            region.querySelectorAll(".landCategoryHeader")
                .forEach(header => {

                    if (
                        categories.includes(header.textContent.trim()) &&
                        header.nextElementSibling?.hidden
                    ) {
                        header.click();
                    }

                });

        });

        // Find updated service in the correct region
        const fieldMap = {
            "Transfer": "transfer",
            "Private Tour": "privateTours",
            "SIC Tour": "sicTours",
            "Local Service": "localServices",
            "Meal": "meals"
        };

        const updatedRegion = window.landData?.find(
            region => String(region._id) === String(service._parentId)
        );

        const updatedService = updatedRegion?.[fieldMap[type]]?.find(
            item => item.name === service.name
        );

        // Refresh right-side details
        if (isPaxDelete && !isLastRate && updatedService) {

            showLandDetails({
                ...updatedService,
                _parentId: service._parentId
            }, type);

        } else {

            document.getElementById("hotelTitle").textContent =
                "No Service Selected";

            document.getElementById("hotelLocation").textContent = "";

            document.getElementById("hotelSummary").innerHTML = "";

            document.getElementById("roomTableHead").innerHTML = "";

            document.getElementById("roomTableBody").innerHTML = `
        <tr>
            <td colspan="4">
                Select a land service to view details.
            </td>
        </tr>
    `;

        }

        // Restore sidebar scroll
        tree.scrollTop = scrollTop;

        alert(result.message || "Deleted successfully");

    } catch (error) {

        console.error(
            "DELETE LAND SERVICE ERROR:",
            error
        );

        alert(error.message);

    }

};

// =====================================================
// LAND SERVICE CATEGORY ACCORDION
// =====================================================

function makeLandCategoriesCollapsible(regionBody) {

    const headers = Array.from(
        regionBody.children
    ).filter(el =>
        el.classList.contains("categoryHeader")
    );

    headers.forEach(header => {

        const categoryBody =
            document.createElement("div");

        categoryBody.className = "landCategoryBody";
        categoryBody.hidden = true;

        // Move existing items into category body

        let next = header.nextElementSibling;

        while (
            next &&
            !next.classList.contains("categoryHeader")
        ) {

            const current = next;

            next = next.nextElementSibling;

            categoryBody.appendChild(current);

        }

        // Add arrow

        const arrow = document.createElement("i");

        arrow.className =
            "fa-solid fa-chevron-right landCategoryArrow";

        header.prepend(arrow);

        header.classList.add("landCategoryHeader");

        header.setAttribute("role", "button");
        header.setAttribute("tabindex", "0");
        header.setAttribute("aria-expanded", "false");

        header.after(categoryBody);

        // Expand / Collapse

        function toggleCategory() {

            const isOpen = categoryBody.hidden;

            categoryBody.hidden = !isOpen;

            header.classList.toggle(
                "landCategoryOpen",
                isOpen
            );

            header.setAttribute(
                "aria-expanded",
                String(isOpen)
            );

        }

        header.addEventListener(
            "click",
            toggleCategory
        );

        header.addEventListener("keydown", event => {

            if (
                event.key === "Enter" ||
                event.key === " "
            ) {
                event.preventDefault();
                toggleCategory();
            }

        });

    });

}
// ==========================================
// LIVE HOTEL SEARCH WITH AUTO EXPAND
// ==========================================

(function setupLiveHotelSearch() {

    const searchInput = document.getElementById("searchHotel");
    const tree = document.getElementById("hotelTree");

    if (!searchInput || !tree) return;

    const originalStates = new Map();

    function resetHotelSearch() {

        originalStates.forEach((state, element) => {

            if (!element.isConnected) return;

            element.style.display = state.display;

            if (state.isBody) {
                element.classList.toggle("open", state.open);
            }

            if (state.isArrow) {
                element.classList.toggle("rotate", state.rotate);
            }

        });

        originalStates.clear();

        tree.querySelector("#hotelSearchNoResults")?.remove();

    }

    function rememberState(element) {

        if (originalStates.has(element)) return;

        originalStates.set(element, {
            display: element.style.display,
            isBody: element.classList.contains("treeBody"),
            open: element.classList.contains("open"),
            isArrow: element.classList.contains("arrow"),
            rotate: element.classList.contains("rotate")
        });

    }

    function runHotelSearch() {

        resetHotelSearch();

        // Search only when Hotels tab is active
        if (!hotelTab.classList.contains("active")) return;

        const query = searchInput.value.trim().toLowerCase();

        if (!query) return;

        const hotels = tree.querySelectorAll(
            ".hotelItem[data-hotel-name]"
        );

        if (!hotels.length) return;

        let matchCount = 0;

        hotels.forEach(item => {

            const searchText = [
                item.dataset.hotelName,
                item.dataset.city,
                item.dataset.region,
                item.dataset.destination
            ].join(" ").toLowerCase();

            const isMatch = searchText.includes(query);

            rememberState(item);

            if (isMatch) {
                matchCount++;
            } else {
                item.style.display = "none";
            }

        });

        // Open matching Region, State, City and Category

        tree.querySelectorAll(".accordion").forEach(header => {

            const body = header.nextElementSibling;

            if (!body || !body.classList.contains("treeBody")) {
                return;
            }

            const card = header.parentElement;

            const hasMatch = Array.from(
                body.querySelectorAll(".hotelItem[data-hotel-name]")
            ).some(item => item.style.display !== "none");

            rememberState(card);
            rememberState(body);

            const arrow = header.querySelector(".arrow");

            if (arrow) {
                rememberState(arrow);
            }

            if (hasMatch) {

                body.classList.add("open");

                if (arrow) {
                    arrow.classList.add("rotate");
                }

            } else {

                card.style.display = "none";

            }

        });

        // No matching hotels

        if (matchCount === 0) {

            const message = document.createElement("div");

            message.id = "hotelSearchNoResults";

            message.style.cssText =
                "padding:20px 10px;text-align:center;" +
                "color:#64748b;font-size:13px;";

            message.textContent = "No matching hotels found.";

            tree.appendChild(message);

        }

    }

    // Live search while typing

    searchInput.addEventListener("input", runHotelSearch);

    // Reset search when switching tabs

    [hotelTab, landTab].forEach(tab => {

        tab.addEventListener("click", () => {

            resetHotelSearch();

            searchInput.value = "";

        });

    });

    // Reapply search when hotel data reloads

    const observer = new MutationObserver(records => {

        const treeChanged = records.some(record =>
            record.target === tree &&
            [...record.addedNodes, ...record.removedNodes]
                .some(node =>
                    node.nodeType === 1 &&
                    node.classList.contains("treeRegion")
                )
        );

        if (treeChanged) {
            runHotelSearch();
        }

    });

    observer.observe(tree, {
        childList: true
    });

})();