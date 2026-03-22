import { generateCases, parseFields, toMarkdown } from "./generator.js";

const fieldsInput = document.querySelector("#fields");
const cards = document.querySelector("#cards");
const markdownOutput = document.querySelector("#markdown");
const caseCount = document.querySelector("#case-count");
const status = document.querySelector("#status");

let latestCases = [];

function render() {
  try {
    const fields = parseFields(fieldsInput.value);
    latestCases = generateCases(fields);
    markdownOutput.textContent = toMarkdown(latestCases);
    caseCount.textContent = `${latestCases.length} cases`;
    cards.innerHTML = "";

    for (const testCase of latestCases) {
      const article = document.createElement("article");
      article.className = "case-card";

      const title = document.createElement("h3");
      title.textContent = testCase.label;

      const code = document.createElement("pre");
      code.textContent = JSON.stringify(testCase.payload, null, 2);

      article.append(title, code);
      cards.append(article);
    }

    status.textContent = "";
  } catch (error) {
    latestCases = [];
    cards.innerHTML = "";
    markdownOutput.textContent = "";
    caseCount.textContent = "0 cases";
    status.textContent = error.message;
  }
}

async function copyText(text, label) {
  try {
    await navigator.clipboard.writeText(text);
    status.textContent = `${label} copied to clipboard.`;
  } catch {
    status.textContent = `Could not copy ${label.toLowerCase()}.`;
  }
}

document.querySelector("#generate").addEventListener("click", render);
document.querySelector("#copy-markdown").addEventListener("click", () => {
  copyText(markdownOutput.textContent, "Markdown");
});
document.querySelector("#copy-json").addEventListener("click", () => {
  copyText(JSON.stringify(latestCases, null, 2), "JSON");
});

render();
