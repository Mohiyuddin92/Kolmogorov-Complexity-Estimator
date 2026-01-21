// ---- Example strings ----
const examples = {
  random: "xkcd#@9$mZpQ!7wLnR2vT8yF3jK6hB4sD1gA5qE0",
  repetitive: "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa",
  structured: "ABCABCABCABCABCABCABCABCABCABCABCABCABCABC",
  english: "The quick brown fox jumps over the lazy dog repeatedly",
  pattern: "0123456789012345678901234567890123456789012"
};

// Elements
const inputTextEl = document.getElementById("inputText");
const charCountEl = document.getElementById("charCount");
const analyzeBtn = document.getElementById("analyzeBtn");
const resetBtn = document.getElementById("resetBtn");
const resultsCard = document.getElementById("resultsCard");

const statOriginal = document.getElementById("statOriginal");
const statRLE = document.getElementById("statRLE");
const statLZW = document.getElementById("statLZW");
const statEntropy = document.getElementById("statEntropy");
const complexityClassEl = document.getElementById("complexityClass");
const avgRatioTextEl = document.getElementById("avgRatioText");
const bestAlgoEl = document.getElementById("bestAlgo");
const chartBarsEl = document.getElementById("chartBars");
const downloadReportBtn = document.getElementById("downloadReportBtn");

const exampleButtons = document.querySelectorAll(".example-btn");

// --- LocalStorage keys ---
const LS_TEXT = "kc_text";
const LS_SELECTED_EXAMPLE = "kc_selected_example";
const LS_ANALYSIS_DONE = "kc_analysis_done";

let selectedExampleKey = "";

// ---- Compression helpers ----

// Run-Length Encoding
function runLengthEncode(str) {
  let encoded = "";
  let count = 1;
  for (let i = 0; i < str.length; i++) {
    if (str[i] === str[i + 1]) {
      count++;
    } else {
      encoded += str[i] + (count > 1 ? count : "");
      count = 1;
    }
  }
  return encoded;
}

// LZW compression (simple)
function lzwCompress(str) {
  if (!str) return [];
  const dictionary = {};
  const data = str.split("");
  const out = [];
  let phrase = data[0];
  let code = 256;

  for (let i = 0; i < 256; i++) {
    dictionary[String.fromCharCode(i)] = i;
  }

  for (let i = 1; i < data.length; i++) {
    const currChar = data[i];
    if (dictionary[phrase + currChar] !== undefined) {
      phrase += currChar;
    } else {
      out.push(dictionary[phrase]);
      dictionary[phrase + currChar] = code++;
      phrase = currChar;
    }
  }
  out.push(dictionary[phrase]);
  return out;
}

// Shannon entropy
function calculateEntropy(str) {
  if (!str.length) return 0;
  const freq = {};
  for (const ch of str) {
    freq[ch] = (freq[ch] || 0) + 1;
  }
  let entropy = 0;
  const len = str.length;
  for (const ch in freq) {
    const p = freq[ch] / len;
    entropy -= p * Math.log2(p);
  }
  return entropy;
}

// Simple vertical bar chart rendering
function renderChart(data) {
  chartBarsEl.innerHTML = "";
  if (!data.length) return;

  const maxSize = Math.max(...data.map(d => d.size)) || 1;

  data.forEach(item => {
    const barDiv = document.createElement("div");
    barDiv.className = "bar";

    const barInner = document.createElement("div");
    barInner.className = "bar-inner";
    const heightPercent = (item.size / maxSize) * 100;
    barInner.style.height = heightPercent + "%";

    const labelDiv = document.createElement("div");
    labelDiv.className = "bar-label";
    labelDiv.textContent = item.name;

    const valueDiv = document.createElement("div");
    valueDiv.className = "bar-value";
    const sizeDisplay = item.size.toFixed
      ? item.size.toFixed(2)
      : item.size;
    valueDiv.textContent = sizeDisplay + " bytes";

    barDiv.appendChild(barInner);
    barDiv.appendChild(labelDiv);
    barDiv.appendChild(valueDiv);

    chartBarsEl.appendChild(barDiv);
  });
}

// ---- Main logic ----
function estimateComplexity() {
  const text = inputTextEl.value;
  if (!text) return;

  // Original size in bytes
  const originalBytes = new TextEncoder().encode(text).length;

  // RLE
  const rle = runLengthEncode(text);
  const rleSize = rle.length;
  const rleRatio = parseFloat(((rleSize / text.length) * 100).toFixed(2));

  // LZW
  const lzw = lzwCompress(text);
  const lzwSize = lzw.length * 2; // approx 2 bytes per code
  const lzwRatio = parseFloat(((lzwSize / originalBytes) * 100).toFixed(2));

  // Entropy
  const entropy = calculateEntropy(text);
  const theoreticalMin = (entropy * text.length) / 8; // bits -> bytes

  // Average compression ratio (for complexity class)
  const avg = (rleRatio + lzwRatio) / 2;
  const avgStr = avg.toFixed(2);

  // Complexity class
  let cls;
  if (avg < 40) {
    cls = "Low Complexity (Highly Compressible)";
  } else if (avg < 70) {
    cls = "Medium Complexity";
  } else if (avg < 90) {
    cls = "High Complexity";
  } else {
    cls = "Very High Complexity (Nearly Random)";
  }

  // Decide which algorithm works best (smallest ratio)
  let bestName = "";
  let bestPercent = 0;

  if (rleRatio < lzwRatio) {
    bestName = "Run-Length Encoding (RLE)";
    bestPercent = rleRatio;
  } else if (lzwRatio < rleRatio) {
    bestName = "LZW Compression";
    bestPercent = lzwRatio;
  } else {
    bestName = "Both (RLE and LZW compress equally)";
    bestPercent = rleRatio; // same as lzwRatio
  }

  // Update stats UI + color coding
  statOriginal.textContent = originalBytes + " bytes";
  statEntropy.textContent = entropy.toFixed(3) + " bits";

  // RLE color-coded
  statRLE.textContent = rleRatio.toFixed(2) + "%";
  statRLE.classList.remove("good", "neutral", "bad");
  if (rleRatio < 100) {
    statRLE.classList.add("good");
  } else if (rleRatio === 100) {
    statRLE.classList.add("neutral");
  } else {
    statRLE.classList.add("bad");
  }

  // LZW color-coded
  statLZW.textContent = lzwRatio.toFixed(2) + "%";
  statLZW.classList.remove("good", "neutral", "bad");
  if (lzwRatio < 100) {
    statLZW.classList.add("good");
  } else if (lzwRatio === 100) {
    statLZW.classList.add("neutral");
  } else {
    statLZW.classList.add("bad");
  }

  // Complexity + average
  complexityClassEl.textContent = "Complexity: " + cls;
  avgRatioTextEl.textContent = "Average compression ratio: " + avgStr + "%";

  // Best algorithm line + color
  bestAlgoEl.textContent =
    "Best algorithm: " +
    bestName +
    " (" +
    bestPercent.toFixed(2) +
    "% of original size)";

  bestAlgoEl.classList.remove("good", "neutral", "bad");
  if (bestPercent < 100) {
    bestAlgoEl.classList.add("good");
  } else if (bestPercent === 100) {
    bestAlgoEl.classList.add("neutral");
  } else {
    bestAlgoEl.classList.add("bad");
  }

  // Chart data
  const chartData = [
    { name: "Original", size: originalBytes },
    { name: "RLE", size: rleSize },
    { name: "LZW", size: lzwSize },
    { name: "Theoretical", size: theoreticalMin }
  ];
  renderChart(chartData);

  // Show results card
  resultsCard.classList.remove("hidden");

  // Save analysis state
  localStorage.setItem(LS_TEXT, text);
  localStorage.setItem(LS_SELECTED_EXAMPLE, selectedExampleKey || "");
  localStorage.setItem(LS_ANALYSIS_DONE, "1");
}

// ---- Restore state on load ----
window.addEventListener("load", () => {
  const savedText = localStorage.getItem(LS_TEXT) || "";
  const savedExample = localStorage.getItem(LS_SELECTED_EXAMPLE) || "";
  const savedAnalysis = localStorage.getItem(LS_ANALYSIS_DONE) || "0";

  if (savedText) {
    inputTextEl.value = savedText;
    charCountEl.textContent = "Characters: " + savedText.length;
    analyzeBtn.disabled = false;
  }

  if (savedExample) {
    selectedExampleKey = savedExample;
    exampleButtons.forEach(btn => {
      const key = btn.getAttribute("data-example");
      if (key === savedExample) {
        btn.classList.add("active");
      } else {
        btn.classList.remove("active");
      }
    });
  }

  // If analysis was already done last time, recompute everything
  if (savedText && savedAnalysis === "1") {
    estimateComplexity();
  }
});

// ---- Events ----

// Text typing
inputTextEl.addEventListener("input", () => {
  const len = inputTextEl.value.length;
  charCountEl.textContent = "Characters: " + len;
  analyzeBtn.disabled = len === 0;

  // Save text; mark analysis as outdated
  localStorage.setItem(LS_TEXT, inputTextEl.value);
  localStorage.setItem(LS_ANALYSIS_DONE, "0");
});

// Example buttons
exampleButtons.forEach(btn => {
  btn.addEventListener("click", () => {
    const key = btn.getAttribute("data-example");
    const value = examples[key] || "";

    selectedExampleKey = key;

    inputTextEl.value = value;
    charCountEl.textContent = "Characters: " + value.length;
    analyzeBtn.disabled = value.length === 0;

    // Highlight active button
    exampleButtons.forEach(b => b.classList.remove("active"));
    btn.classList.add("active");

    // Save example + text, but not analysis yet
    localStorage.setItem(LS_TEXT, value);
    localStorage.setItem(LS_SELECTED_EXAMPLE, key);
    localStorage.setItem(LS_ANALYSIS_DONE, "0");
  });
});

// Analyze click
analyzeBtn.addEventListener("click", estimateComplexity);

// Reset button
resetBtn.addEventListener("click", () => {
  // Clear text
  inputTextEl.value = "";
  charCountEl.textContent = "Characters: 0";
  analyzeBtn.disabled = true;

  // Clear example highlights
  exampleButtons.forEach(btn => btn.classList.remove("active"));

  // Hide results area
  resultsCard.classList.add("hidden");

  // Clear chart
  chartBarsEl.innerHTML = "";

  // Clear output fields
  statOriginal.textContent = "0 bytes";
  statRLE.textContent = "0%";
  statLZW.textContent = "0%";
  statEntropy.textContent = "0 bits";
  complexityClassEl.textContent = "Complexity: -";
  avgRatioTextEl.textContent = "Average compression ratio: -";
  bestAlgoEl.textContent = "Best algorithm: -";

  // Clear localStorage
  localStorage.removeItem(LS_TEXT);
  localStorage.removeItem(LS_SELECTED_EXAMPLE);
  localStorage.removeItem(LS_ANALYSIS_DONE);

  selectedExampleKey = "";
});

// Report download logic
downloadReportBtn.addEventListener("click", () => {
  const text = inputTextEl.value || "(no text)";

  const report =
`KOLMOGOROV COMPLEXITY ANALYSIS REPORT
-------------------------------------

Input Text:
${text}

-------------------------------------
COMPRESSION RESULTS
-------------------------------------

Original Size: ${statOriginal.textContent}
RLE Compression Ratio: ${statRLE.textContent}
LZW Compression Ratio: ${statLZW.textContent}
Shannon Entropy: ${statEntropy.textContent}

${bestAlgoEl.textContent}

${complexityClassEl.textContent}
${avgRatioTextEl.textContent}

-------------------------------------
INTERPRETATION
-------------------------------------

• RLE compression detects repeated characters.
• LZW compression detects repeated patterns or substrings.
• A ratio above 100% means the algorithm expanded the data.
• Higher entropy indicates more randomness and lower compressibility.
• Kolmogorov complexity is approximated using these ratios.
• The best algorithm is chosen based on minimum compressed size.
`;

  const blob = new Blob([report], { type: "text/plain" });
  const url = URL.createObjectURL(blob);

  const a = document.createElement("a");
  a.href = url;
  a.download = "kolmogorov_complexity_report.txt";
  a.click();

  URL.revokeObjectURL(url);
});
