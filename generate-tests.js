
const fs = require("fs");
const path = require("path");

const root = __dirname;

console.log("Starting Online Test Portal build...");

const files = fs.readdirSync(root, {
    withFileTypes: true
});

const tests = [];

for (const item of files) {

    if (!item.isFile()) continue;

    const fileName = item.name;

    if (!/\.html$/i.test(fileName)) continue;

    if (fileName.toLowerCase() === "index.html") continue;

    const filePath = path.join(root, fileName);

    const html = fs.readFileSync(filePath, "utf8");

    const titleMatch = html.match(
        /<title[^>]*>([\s\S]*?)<\/title>/i
    );

    let title = titleMatch
        ? titleMatch[1]
            .replace(/<[^>]*>/g, "")
            .replace(/\s+/g, " ")
            .trim()
        : "";

    if (!title) {
        title = fileName.replace(/\.html$/i, "");
    }

    tests.push({
        title,
        file: fileName
    });

}

tests.sort((a, b) =>
    a.title.localeCompare(b.title, "hi")
);

const outputPath = path.join(root, "tests.json");

fs.writeFileSync(
    outputPath,
    JSON.stringify(tests, null, 2),
    "utf8"
);

console.log("Build completed successfully!");
console.log("Total HTML tests:", tests.length);
console.log("Generated: tests.json");
