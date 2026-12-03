
/* =====================================================
   AUTOMATIC ONLINE TEST EXAM PORTAL
   Netlify + GitHub Pages Compatible
   Automatic HTML Test Scanner
===================================================== */


/* =====================================================
   1. HTML ELEMENTS
===================================================== */

const scanFolder = document.getElementById("scanFolder");
const folderStatus = document.getElementById("folderStatus");

const totalTests = document.getElementById("totalTests");
const portalStatus = document.getElementById("portalStatus");
const resultCount = document.getElementById("resultCount");

const examGrid = document.getElementById("examGrid");
const emptyMessage = document.getElementById("emptyMessage");
const searchInput = document.getElementById("searchInput");


/* =====================================================
   2. GLOBAL VARIABLES
===================================================== */

let allTests = [];
let isScanning = false;


/* =====================================================
   3. CHECK REQUIRED HTML ELEMENTS
===================================================== */

function checkElements() {

    const requiredElements = [
        scanFolder,
        folderStatus,
        totalTests,
        portalStatus,
        resultCount,
        examGrid,
        emptyMessage,
        searchInput
    ];

    if (requiredElements.some(element => !element)) {

        console.error(
            "Portal HTML में कुछ आवश्यक IDs नहीं मिलीं।"
        );

        return false;
    }

    return true;
}


/* =====================================================
   4. SHOW EMPTY MESSAGE
===================================================== */

function showEmptyMessage(title, message) {

    emptyMessage.style.display = "block";

    const heading = emptyMessage.querySelector("h3");
    const paragraph = emptyMessage.querySelector("p");

    if (heading) {
        heading.textContent = title;
    }

    if (paragraph) {
        paragraph.textContent = message;
    }

}


/* =====================================================
   5. GENERATE TEST CARD
===================================================== */

function createTestCard(test, index) {
    const card = document.createElement("div");
    card.className = "exam-card";

    // TOP IMAGE SECTION
    const banner = document.createElement("div");
    banner.className = "exam-banner";

    const bannerOverlay = document.createElement("div");
    bannerOverlay.className = "exam-banner-overlay";

    const bannerLabel = document.createElement("span");
    bannerLabel.textContent = "ONLINE EXAMINATION";

    bannerOverlay.appendChild(bannerLabel);
    banner.appendChild(bannerOverlay);

    // TEST INFORMATION
    const content = document.createElement("div");
    content.className = "exam-content";

    const number = document.createElement("span");
    number.className = "exam-number";
    const testNumberMatch = test.file.match(/^CTET_(\d+)\.html$/i);
    number.textContent = testNumberMatch
        ? "TEST" + testNumberMatch[1]
        : "TEST " + (index + 1);

    const title = document.createElement("h3");
    title.textContent = test.title;

    const fileName = document.createElement("p");
    fileName.className = "file-name";
    fileName.textContent = "📄 " + test.file;

    content.appendChild(number);
    content.appendChild(title);
    content.appendChild(fileName);

    // BUTTON SECTION
    const footer = document.createElement("div");
    footer.className = "exam-card-footer";

    const button = document.createElement("a");
    button.className = "start-btn";
    button.textContent = "टेस्ट शुरू करें →";
    button.href = "./" + encodeURIComponent(test.file);
    button.target = "_blank";
    button.rel = "noopener noreferrer";

    footer.appendChild(button);

    card.appendChild(banner);
    card.appendChild(content);
    card.appendChild(footer);

    return card;
}


/* =====================================================
   6. DISPLAY ALL TESTS
===================================================== */

function displayTests(tests) {

    examGrid.innerHTML = "";

    if (tests.length === 0) {

        showEmptyMessage(
            "कोई टेस्ट उपलब्ध नहीं है!",
            "इस फोल्डर में कोई HTML टेस्ट फाइल नहीं मिली।"
        );

        totalTests.textContent = "0";

        resultCount.textContent = "0 टेस्ट";

        return;
    }

    emptyMessage.style.display = "none";

    const fragment = document.createDocumentFragment();

    tests.forEach((test, index) => {

        const card = createTestCard(test, index);

        fragment.appendChild(card);

    });

    examGrid.appendChild(fragment);

    totalTests.textContent = tests.length;

    resultCount.textContent =
        tests.length + " टेस्ट";

}


/* =====================================================
   7. SEARCH TESTS
===================================================== */

function searchTests() {

    const searchText = searchInput.value
        .trim()
        .toLowerCase();

    if (!searchText) {

        displayTests(allTests);

        return;
    }

    const filteredTests = allTests.filter(test => {

        return (
            test.title.toLowerCase().includes(searchText) ||
            test.file.toLowerCase().includes(searchText)
        );

    });

    displayTests(filteredTests);

    if (filteredTests.length === 0) {

        showEmptyMessage(
            "कोई परीक्षा नहीं मिली!",
            "दूसरे नाम से खोजने का प्रयास करें।"
        );

    }

}


/* =====================================================
   8. SCAN TESTS FROM tests.json
===================================================== */

async function scanTests() {

    if (isScanning) {
        return;
    }

    isScanning = true;

    scanFolder.disabled = true;

    scanFolder.textContent = "⏳ Scanning...";

    folderStatus.textContent =
        "⏳ ऑनलाइन टेस्ट फाइलों की सूची प्राप्त की जा रही है...";

    portalStatus.textContent = "Scanning";

    try {

        // Browser Cache से पुरानी सूची न लें
        const response = await fetch(
            "./tests.json?t=" + Date.now(),
            {
                method: "GET",
                cache: "no-store"
            }
        );

        if (!response.ok) {

            throw new Error(
                "tests.json नहीं मिला। कृपया वेबसाइट का Build जाँचें।"
            );

        }

        const data = await response.json();

        if (!Array.isArray(data)) {

            throw new Error(
                "tests.json का डेटा सही फॉर्मेट में नहीं है।"
            );

        }

        // केवल सही HTML फाइलें रखें
        allTests = data.filter(test => {

            if (
                !test ||
                typeof test.file !== "string" ||
                typeof test.title !== "string"
            ) {
                return false;
            }

            const fileName = test.file.trim();

            // केवल HTML फाइलें
            if (!fileName.toLowerCase().endsWith(".html")) {
                return false;
            }

            // INDEX.html को छोड़ें
            if (fileName.toLowerCase() === "index.html") {
                return false;
            }

            // केवल उसी फोल्डर की फाइलें
            if (
                fileName.includes("/") ||
                fileName.includes("\\") ||
                fileName.includes("..")
            ) {
                return false;
            }

            return true;

        });

        // डुप्लीकेट फाइलें हटाएँ
        const uniqueFiles = new Map();

        allTests.forEach(test => {

            const key = test.file.toLowerCase();

            if (!uniqueFiles.has(key)) {
                uniqueFiles.set(key, test);
            }

        });

        allTests = Array.from(uniqueFiles.values());

        // नाम के अनुसार क्रमबद्ध करें
        allTests.sort((a, b) =>
            a.title.localeCompare(b.title, "hi")
        );

        // Search खाली करें
        searchInput.value = "";

        // टेस्ट दिखाएँ
        displayTests(allTests);

        // Portal Status
        portalStatus.textContent = "Ready";

        folderStatus.textContent =
            "✅ स्कैन पूरा हुआ! कुल " +
            allTests.length +
            " HTML टेस्ट मिले।";

    } catch (error) {

        console.error("Test scanning error:", error);

        allTests = [];

        examGrid.innerHTML = "";

        totalTests.textContent = "0";

        resultCount.textContent = "0 टेस्ट";

        portalStatus.textContent = "Error";

        folderStatus.textContent =
            "❌ " + error.message;

        showEmptyMessage(
            "टेस्ट लोड नहीं हो पाए!",
            "tests.json उपलब्ध नहीं है या उसमें कोई समस्या है। Netlify Build जाँचें।"
        );

    } finally {

        isScanning = false;

        scanFolder.disabled = false;

        scanFolder.textContent = "🔄 Refresh / Scan";

    }

}


/* =====================================================
   9. REFRESH / SCAN BUTTON
===================================================== */

scanFolder.addEventListener("click", function () {

    scanTests();

});


/* =====================================================
   10. SEARCH INPUT EVENT
===================================================== */

searchInput.addEventListener("input", function () {

    searchTests();

});


/* =====================================================
   11. INITIALIZE PORTAL
===================================================== */

function initializePortal() {

    if (!checkElements()) {
        return;
    }

    // शुरुआती स्थिति
    totalTests.textContent = "0";

    resultCount.textContent = "0 टेस्ट";

    portalStatus.textContent = "Loading";

    folderStatus.textContent =
        "परीक्षाओं की सूची लोड हो रही है...";

    // वेबसाइट खुलते ही स्कैन
    scanTests();

}


/* =====================================================
   12. START PORTAL
===================================================== */

if (document.readyState === "loading") {

    document.addEventListener(
        "DOMContentLoaded",
        initializePortal
    );

} else {

    initializePortal();

}

// =================================
// WEBSITE VISITOR COUNTER
// HTML + CSS + JAVASCRIPT
// =================================

(function () {

    const today = new Date().toLocaleDateString('en-CA');

    let totalVisitors = Number(
        localStorage.getItem('ctet_total_visitors') || 0
    );

    const lastVisit = localStorage.getItem('ctet_last_visit');

    // एक ब्राउजर को एक दिन में एक बार गिनें
    if (lastVisit !== today) {

        totalVisitors++;

        localStorage.setItem(
            'ctet_total_visitors',
            totalVisitors
        );

        localStorage.setItem(
            'ctet_last_visit',
            today
        );
    }

    const counter = document.getElementById('visitorCount');

    if (counter) {
        counter.textContent = totalVisitors.toLocaleString('en-IN');
    }

})();
