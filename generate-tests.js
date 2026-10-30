
const fs = require("fs");
const path = require("path");

const root = __dirname;

const files = fs.readdirSync(root, {
    withFileTypes: true
});

const tests = files
    .filter(item =>
        item.isFile() &&
        /\.html$/i.test(item.name) &&
        item.name.toLowerCase() !== "index.html"
    )
    .map(item => {
        const fileName = item.name;
        const html = fs.readFileSync(
            path.join(root, fileName),
            "utf8"
        );

        const titleMatch = html.match(
            /<title[^>]*>([\s\S]*?)<\/title>/i
        );

        const title = titleMatch
            ? titleMatch[1].replace(/<[^>]*>/g, "").trim()
            : fileName.replace(/\.html$/i, "");

        return {
            title: title || fileName,
            file: fileName
        };
    })
    .sort((a, b) => a.title.localeCompare(b.title));

fs.writeFileSync(
    path.join(root, "tests.json"),
    JSON.stringify(tests, null, 2),
    "utf8"
);

console.log(`${tests.length} HTML tests generated.`);
