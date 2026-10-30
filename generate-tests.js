
const fs = require("fs");
const path = require("path");

const root = __dirname;

console.log("Starting HTML test file scanning...");

const files = fs.readdirSync(root, {
    withFileTypes: true
});

const tests = [];

for (const item of files) {

    // केवल फाइलें
    if (!item.isFile()) continue;

    const fileName = item.name;

    // केवल HTML फाइलें
    if (!fileName.toLowerCase().endsWith(".html")) {
        continue;
    }

    // index.html को छोड़ दें
    if (fileName.toLowerCase() === "index.html") {
        continue;
    }

    const filePath = path.join(root, fileName);

    const html = fs.readFileSync(filePath, "utf8");

    // HTML Title प्राप्त करें
    const titleMatch = html.match(
        /<title[^>]*>([\s\S]*?)<\/title>/i
    );

    let title = titleMatch
        ? titleMatch[1].replace(/<[^>]*>/g, "").trim()
        : "";

    // Title नहीं होने पर फाइल का नाम
    if (!title) {
        title = fileName.replace(/\.html$/i, "");
    }

    tests.push({
        title: title,
        file: fileName
    });

}

// टेस्ट नाम के अनुसार क्रमबद्ध करें
tests.sort((a, b) =>
    a.title.localeCompare(b.title, "hi")
);

// tests.json बनाएँ
const outputPath = path.join(root, "tests.json");

fs.writeFileSync(
    outputPath,
    JSON.stringify(tests, null, 2),
    "utf8"
);

console.log("--------------------------------");
console.log("HTML scanning completed!");
console.log("Total tests found:", tests.length);
console.log("Generated file: tests.json");
console.log("--------------------------------");
