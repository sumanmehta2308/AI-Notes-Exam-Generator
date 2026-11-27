const fs = require("fs");
const path = require("path");

function printTree(dir, prefix = "") {
  const files = fs.readdirSync(dir);

  // Filter out what you don't want to see
  const filteredFiles = files.filter((file) => {
    if (file === "node_modules" || file === ".git" || file === "public")
      return false;
    if (file.endsWith(".cpp") || file.endsWith(".txt")) return false;
    return true;
  });

  filteredFiles.forEach((file, index) => {
    const isLast = index === filteredFiles.length - 1;
    const fullPath = path.join(dir, file);
    const isDirectory = fs.statSync(fullPath).isDirectory();

    // Beautiful tree formatting markers
    const marker = isLast ? "└── " : "├── ";
    console.log(`${prefix}${marker}${file}`);

    // If it's a folder, dive inside it with an updated prefix
    if (isDirectory) {
      const newPrefix = prefix + (isLast ? "    " : "│   ");
      printTree(fullPath, newPrefix);
    }
  });
}

console.log("Food Delivery");
printTree(".");
