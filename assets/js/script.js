
/* =====================================================
   AUTOMATIC ONLINE TEST EXAM PORTAL
   Folder Picker + IndexedDB + Auto Scan + Search
===================================================== */


/* =====================================================
   1. HTML ELEMENTS
===================================================== */

const selectFolder = document.getElementById("selectFolder");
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

let directoryHandle = null;
let allTests = [];

const DB_NAME = "OnlineExamPortalDB";
const STORE_NAME = "folders";
const HANDLE_KEY = "selectedTestFolder";


/* =====================================================
   3. BROWSER SUPPORT CHECK
===================================================== */

function checkBrowserSupport() {

    if (!("showDirectoryPicker" in window)) {

        folderStatus.textContent =
            "❌ आपका ब्राउज़र Folder Picker को सपोर्ट नहीं करता। Chrome या Edge इस्तेमाल करें।";

        portalStatus.textContent = "Unsupported";

        selectFolder.disabled = true;
        scanFolder.disabled = true;

        emptyMessage.style.display = "block";

        emptyMessage.querySelector("h3").textContent =
            "ब्राउज़र सपोर्ट उपलब्ध नहीं है!";

        emptyMessage.querySelector("p").textContent =
            "कृपया Google Chrome या Microsoft Edge के नए संस्करण में पोर्टल खोलें।";

        return false;
    }

    return true;
}


/* =====================================================
   4. INDEXED DB OPEN
===================================================== */

function openDatabase() {

    return new Promise((resolve, reject) => {

        const request = indexedDB.open(DB_NAME, 1);

        request.onupgradeneeded = function (event) {

            const db = event.target.result;

            if (!db.objectStoreNames.contains(STORE_NAME)) {
                db.createObjectStore(STORE_NAME);
            }

        };

        request.onsuccess = function () {
            resolve(request.result);
        };

        request.onerror = function () {
            reject(request.error);
        };

    });

}


/* =====================================================
   5. SAVE SELECTED FOLDER
===================================================== */

async function saveFolder(handle) {

    const db = await openDatabase();

    return new Promise((resolve, reject) => {

        const transaction = db.transaction(
            STORE_NAME,
            "readwrite"
        );

        const store = transaction.objectStore(STORE_NAME);

        store.put(handle, HANDLE_KEY);

        transaction.oncomplete = function () {
            db.close();
            resolve(true);
        };

        transaction.onerror = function () {
            db.close();
            reject(transaction.error);
        };

    });

}


/* =====================================================
   6. GET SAVED FOLDER
===================================================== */

async function getSavedFolder() {

    const db = await openDatabase();

    return new Promise((resolve, reject) => {

        const transaction = db.transaction(
            STORE_NAME,
            "readonly"
        );

        const store = transaction.objectStore(STORE_NAME);

        const request = store.get(HANDLE_KEY);

        request.onsuccess = function () {
            const result = request.result || null;
            db.close();
            resolve(result);
        };

        request.onerror = function () {
            db.close();
            reject(request.error);
        };

    });

}


/* =====================================================
   7. REMOVE SAVED FOLDER
===================================================== */

async function removeSavedFolder() {

    const db = await openDatabase();

    return new Promise((resolve, reject) => {

        const transaction = db.transaction(
            STORE_NAME,
            "readwrite"
        );

        const store = transaction.objectStore(STORE_NAME);

        store.delete(HANDLE_KEY);

        transaction.oncomplete = function () {
            db.close();
            resolve(true);
        };

        transaction.onerror = function () {
            db.close();
            reject(transaction.error);
        };

    });

}


/* =====================================================
   8. CHECK FOLDER PERMISSION
===================================================== */

async function checkPermission(handle) {

    const options = {
        mode: "read"
    };

    let permission = await handle.queryPermission(options);

    if (permission === "granted") {
        return true;
    }

    return false;

}


/* =====================================================
   9. SELECT NEW TEST FOLDER
===================================================== */

selectFolder.addEventListener("click", async function () {

    try {

        directoryHandle = await window.showDirectoryPicker({
            mode: "read"
        });

        // फोल्डर सेव करें
        await saveFolder(directoryHandle);

        folderStatus.textContent =
            "✅ फोल्डर सफलतापूर्वक चुना और सेव किया गया।";

        scanFolder.disabled = false;

        // चुने गए फोल्डर को स्कैन करें
        await scanTests();

    } catch (error) {

        console.error("Folder selection error:", error);

        if (error.name === "AbortError") {

            folderStatus.textContent =
                "आपने फोल्डर चयन रद्द कर दिया।";

        } else {

            folderStatus.textContent =
                "फोल्डर चुनने में समस्या हुई: " + error.message;

        }

    }

});


/* =====================================================
   10. MANUAL REFRESH / SCAN BUTTON
===================================================== */

scanFolder.addEventListener("click", async function () {

    if (!directoryHandle) {

        folderStatus.textContent =
            "पहले TEST FOLDER चुनें।";

        return;
    }

    await scanTests();

});


/* =====================================================
   11. SCAN ALL HTML TEST FILES
===================================================== */

async function scanTests() {

    if (!directoryHandle) {
        return;
    }

    try {

        scanFolder.disabled = true;

        folderStatus.textContent =
            "⏳ टेस्ट फाइलों को स्कैन किया जा रहा है...";

        portalStatus.textContent = "Scanning";

        // अनुमति जांचें
        let permission = await directoryHandle.queryPermission({
            mode: "read"
        });

        // अनुमति नहीं है तो यूजर से अनुमति मांगें
        if (permission !== "granted") {

            permission = await directoryHandle.requestPermission({
                mode: "read"
            });

        }

        if (permission !== "granted") {

            throw new Error(
                "फोल्डर पढ़ने की अनुमति नहीं मिली।"
            );

        }

        allTests = [];

        // चुने गए फोल्डर की सभी फाइलें पढ़ें
        for await (const entry of directoryHandle.values()) {

            if (entry.kind !== "file") {
                continue;
            }

            const fileName = entry.name;

            // केवल HTML फाइलें लें
            if (!fileName.toLowerCase().endsWith(".html")) {
                continue;
            }

            // INDEX.html को छोड़ दें
            if (fileName.toLowerCase() === "index.html") {
                continue;
            }

            const file = await entry.getFile();

            // HTML का टेक्स्ट पढ़ें
            const htmlText = await file.text();

            // HTML को Parse करें
            const parser = new DOMParser();

            const documentData = parser.parseFromString(
                htmlText,
                "text/html"
            );

            // Title प्राप्त करें
            let testTitle = documentData.title.trim();

            // Title नहीं है तो फाइल का नाम दिखाएं
            if (!testTitle) {

                testTitle = fileName
                    .replace(/\.html$/i, "")
                    .replace(/[-_]/g, " ");

            }

            allTests.push({
                title: testTitle,
                file: fileName,
                size: file.size,
                modified: file.lastModified
            });

        }

        // नाम के अनुसार Sort करें
        allTests.sort((a, b) =>
            a.title.localeCompare(b.title, "hi")
        );

        // कार्ड दिखाएं
        displayTests(allTests);

        totalTests.textContent = allTests.length;

        resultCount.textContent =
            allTests.length + " टेस्ट";

        portalStatus.textContent = "Ready";

        folderStatus.textContent =
            "✅ फोल्डर स्कैन पूरा हुआ। " +
            allTests.length +
            " टेस्ट मिले।";

    } catch (error) {

        console.error("Scanning error:", error);

        portalStatus.textContent = "Error";

        folderStatus.textContent =
            "❌ " + error.message;

        emptyMessage.style.display = "block";

        emptyMessage.querySelector("h3").textContent =
            "टेस्ट लोड नहीं हो पाए!";

        emptyMessage.querySelector("p").textContent =
            "फोल्डर की अनुमति जांचें और Refresh / Scan दोबारा दबाएँ।";

    } finally {

        scanFolder.disabled = false;

    }

}


/* =====================================================
   12. DISPLAY TEST CARDS
===================================================== */

function displayTests(tests) {

    examGrid.innerHTML = "";

    if (tests.length === 0) {

        emptyMessage.style.display = "block";

        emptyMessage.querySelector("h3").textContent =
            "कोई टेस्ट उपलब्ध नहीं है!";

        emptyMessage.querySelector("p").textContent =
            "चुने गए फोल्डर में कोई HTML टेस्ट फाइल नहीं मिली।";

        totalTests.textContent = "0";
        resultCount.textContent = "0 टेस्ट";

        return;
    }

    emptyMessage.style.display = "none";

    tests.forEach((test, index) => {

        const card = document.createElement("div");

        card.className = "exam-card";

        const title = document.createElement("h3");

        title.textContent = test.title;

        const fileName = document.createElement("p");

        fileName.className = "file-name";

        fileName.textContent = test.file;

        const number = document.createElement("div");

        number.className = "exam-number";

        number.textContent = "TEST " + (index + 1);

        const button = document.createElement("a");

        button.className = "start-btn";

        button.textContent = "टेस्ट शुरू करें →";

        // INDEX.html जिस URL से खुला है,
        // उसी स्थान पर टेस्ट फाइलें उपलब्ध होनी चाहिए।
        button.href = new URL(
            encodeURIComponent(test.file),
            window.location.href
        ).href;

        button.target = "_blank";

        button.rel = "noopener";

        card.appendChild(number);
        card.appendChild(title);
        card.appendChild(fileName);
        card.appendChild(button);

        examGrid.appendChild(card);

    });

    totalTests.textContent = tests.length;

    resultCount.textContent =
        tests.length + " टेस्ट";

}


/* =====================================================
   13. SEARCH TESTS
===================================================== */

searchInput.addEventListener("input", function () {

    const searchText = this.value
        .trim()
        .toLowerCase();

    const filteredTests = allTests.filter(test => {

        return (
            test.title.toLowerCase().includes(searchText) ||
            test.file.toLowerCase().includes(searchText)
        );

    });

    displayTests(filteredTests);

    resultCount.textContent =
        filteredTests.length + " टेस्ट";

});


/* =====================================================
   14. INITIALIZE SAVED FOLDER ON PAGE LOAD
===================================================== */

async function initializeFolder() {

    try {

        // पहले से सेव फोल्डर प्राप्त करें
        const savedFolder = await getSavedFolder();

        // पहली बार वेबसाइट खोलने पर
        if (!savedFolder) {

            directoryHandle = null;

            folderStatus.textContent =
                "⚠️ पहली बार उपयोग कर रहे हैं। कृपया TEST FOLDER चुनें।";

            totalTests.textContent = "0";
            resultCount.textContent = "0 टेस्ट";
            portalStatus.textContent = "Folder Required";

            examGrid.innerHTML = "";

            emptyMessage.style.display = "block";

            emptyMessage.querySelector("h3").textContent =
                "टेस्ट फोल्डर चुनना आवश्यक है!";

            emptyMessage.querySelector("p").textContent =
                "पोर्टल शुरू करने के लिए ऊपर दिए गए TEST FOLDER चुनें बटन पर क्लिक करें।";

            scanFolder.disabled = true;
            selectFolder.disabled = false;

            return;

        }

        // सेव किया हुआ फोल्डर प्राप्त हुआ
        directoryHandle = savedFolder;

        const permission = await checkPermission(directoryHandle);

        if (permission) {

            folderStatus.textContent =
                "✅ सेव किया हुआ फोल्डर मिल गया। टेस्ट लोड हो रहे हैं...";

            scanFolder.disabled = false;

            // अपने आप स्कैन करें
            await scanTests();

        } else {

            folderStatus.textContent =
                "📂 आपका पुराना फोल्डर सेव है। Refresh / Scan दबाकर अनुमति दें।";

            portalStatus.textContent = "Permission Required";

            scanFolder.disabled = false;

            emptyMessage.style.display = "block";

            emptyMessage.querySelector("h3").textContent =
                "फोल्डर की अनुमति आवश्यक है!";

            emptyMessage.querySelector("p").textContent =
                "अपने पुराने टेस्ट फोल्डर की अनुमति देने के लिए Refresh / Scan दबाएँ।";

        }

    } catch (error) {

        console.error("Initialization error:", error);

        directoryHandle = null;

        folderStatus.textContent =
            "फोल्डर लोड नहीं हो पाया। कृपया दोबारा TEST FOLDER चुनें।";

        portalStatus.textContent = "Not Ready";

        scanFolder.disabled = true;
        selectFolder.disabled = false;

        emptyMessage.style.display = "block";

        emptyMessage.querySelector("h3").textContent =
            "टेस्ट फोल्डर उपलब्ध नहीं है!";

        emptyMessage.querySelector("p").textContent =
            "कृपया TEST FOLDER चुनें बटन से अपना फोल्डर दोबारा चुनें।";

    }

}


/* =====================================================
   15. START PORTAL
===================================================== */

if (checkBrowserSupport()) {

    initializeFolder();

}
