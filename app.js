
// AUTOCOMPLETE ENGINE: TRIE + MAX HEAP + HASH MAP

class TrieNode {
  constructor() {
    this.children = {};
    this.isWord = false;
    this.frequency = 0;
  }
}

class Trie {
  constructor() {
    this.root = new TrieNode();
    this.words = new Map();
  }

  insert(word, frequency = 1) {
    word = word.toLowerCase().trim();
    if (!word) return;

    let node = this.root;

    for (const char of word) {
      if (!node.children[char]) {
        node.children[char] = new TrieNode();
      }
      node = node.children[char];
    }

    node.isWord = true;
    node.frequency = frequency;
    this.words.set(word, frequency);
  }

  findPrefix(prefix) {
    let node = this.root;

    for (const char of prefix.toLowerCase()) {
      node = node.children[char];
      if (!node) return [];
    }

    const results = [];

    const collect = (current, word) => {
      if (current.isWord) {
        results.push({
          word,
          frequency: current.frequency
        });
      }

      for (const char in current.children) {
        collect(current.children[char], word + char);
      }
    };

    collect(node, prefix.toLowerCase());
    return results;
  }
}

class MaxHeap {
  constructor() {
    this.heap = [];
  }

  push(item) {
    this.heap.push(item);
    let i = this.heap.length - 1;

    while (i > 0) {
      const parent = Math.floor((i - 1) / 2);
      if (this.heap[parent].frequency >= this.heap[i].frequency) break;

      [this.heap[parent], this.heap[i]] =
        [this.heap[i], this.heap[parent]];

      i = parent;
    }
  }

  pop() {
    if (!this.heap.length) return null;

    const max = this.heap[0];
    const last = this.heap.pop();

    if (this.heap.length) {
      this.heap[0] = last;
      let i = 0;

      while (true) {
        let largest = i;
        const left = 2 * i + 1;
        const right = 2 * i + 2;

        if (
          left < this.heap.length &&
          this.heap[left].frequency > this.heap[largest].frequency
        ) largest = left;

        if (
          right < this.heap.length &&
          this.heap[right].frequency > this.heap[largest].frequency
        ) largest = right;

        if (largest === i) break;

        [this.heap[i], this.heap[largest]] =
          [this.heap[largest], this.heap[i]];

        i = largest;
      }
    }

    return max;
  }
}

const trie = new Trie();
const userHistory = new Map();

let searchCount = 0;
let totalResponseTime = 0;
const activeUser = "user_001";

userHistory.set(activeUser, []);

const sampleWords = [
  ["apple", 95],
  ["application", 85],
  ["appreciate", 65],
  ["apply", 55],
  ["app", 40],
  ["python", 100],
  ["programming", 90],
  ["program", 75],
  ["project", 60],
  ["javascript", 95],
  ["java", 80],
  ["database", 90],
  ["data", 100],
  ["dashboard", 70],
  ["machine", 85],
  ["machinelearning", 75],
  ["computer", 80],
  ["coding", 65],
  ["code", 95],
  ["developer", 60]
];

sampleWords.forEach(([word, frequency]) => {
  trie.insert(word, frequency);
});

const wordCount = document.getElementById("wordCount");
const searchCountElement = document.getElementById("searchCount");
const avgTime = document.getElementById("avgTime");
const searchInput = document.getElementById("searchInput");
const suggestions = document.getElementById("suggestions");
const resultLabel = document.getElementById("resultLabel");
const keywordList = document.getElementById("keywordList");
const historyList = document.getElementById("historyList");

function updateStats() {
  wordCount.textContent = trie.words.size;
  searchCountElement.textContent = searchCount;
  avgTime.innerHTML =
    (searchCount ? totalResponseTime / searchCount : 0).toFixed(2) +
    " <em>ms</em>";
}

function renderKeywords() {
  keywordList.innerHTML = "";

  [...trie.words.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 10)
    .forEach(([word, frequency]) => {
      const item = document.createElement("span");
      item.className = "keyword";
      item.textContent = word + " (" + frequency + ")";
      keywordList.appendChild(item);
    });
}

function renderHistory() {
  const history = userHistory.get(activeUser) || [];

  if (!history.length) {
    historyList.innerHTML =
      '<p class="muted">Your searches will be listed here.</p>';
    return;
  }

  historyList.innerHTML = "";

  history.forEach(word => {
    const item = document.createElement("p");
    item.className = "history-item";
    item.textContent = "⌕  " + word;
    historyList.appendChild(item);
  });
}

function showSuggestions(prefix) {
  suggestions.innerHTML = "";

  if (!prefix.trim()) {
    suggestions.className = "suggestions empty-state";
    suggestions.innerHTML =
      '<div class="empty-icon">⌕</div><b>Your suggestions will appear here</b><span>Type a prefix to explore trie search.</span>';
    resultLabel.textContent = "Start typing to see suggestions";
    return;
  }

  const start = performance.now();

  const matches = trie.findPrefix(prefix);
  const heap = new MaxHeap();

  matches.forEach(item => heap.push(item));

  const topResults = [];
  while (heap.heap.length && topResults.length < 5) {
    topResults.push(heap.pop());
  }

  const elapsed = performance.now() - start;
  totalResponseTime += elapsed;
  searchCount++;

  resultLabel.textContent =
    topResults.length + " suggestions found for “" + prefix + "”";

  if (!topResults.length) {
    suggestions.className = "suggestions empty-state";
    suggestions.innerHTML =
      "<b>No matching words found</b><span>Try another prefix.</span>";
  } else {
    suggestions.className = "suggestions";

    topResults.forEach((item, index) => {
      const row = document.createElement("button");
      row.className = "suggestion-item";
      row.type = "button";

      const name = document.createElement("b");
      name.textContent = item.word;

      const frequency = document.createElement("span");
      frequency.textContent = "Frequency: " + item.frequency;

      row.appendChild(name);
      row.appendChild(frequency);

      row.addEventListener("click", () => {
        searchInput.value = item.word;
        addToHistory(item.word);
        showSuggestions(item.word);
      });

      suggestions.appendChild(row);
    });
  }

  updateStats();
}

function addToHistory(word) {
  const history = userHistory.get(activeUser) || [];
  history.unshift(word);
  userHistory.set(activeUser, history.slice(0, 10));
  renderHistory();
}

searchInput.addEventListener("input", () => {
  showSuggestions(searchInput.value);
});

searchInput.addEventListener("keydown", event => {
  if (event.key === "Enter" && searchInput.value.trim()) {
    addToHistory(searchInput.value.trim());
  }
});

document.getElementById("clearHistory").addEventListener("click", () => {
  userHistory.set(activeUser, []);
  renderHistory();
});

document.getElementById("addWord").addEventListener("click", () => {
  const wordInput = document.getElementById("newWord");
  const frequencyInput = document.getElementById("newFrequency");

  const word = wordInput.value.trim().toLowerCase();
  const frequency = Math.max(1, Number(frequencyInput.value) || 1);

  if (!word) {
    alert("Please enter a word.");
    return;
  }

  trie.insert(word, frequency);
  wordInput.value = "";

  updateStats();
  renderKeywords();
  showSuggestions(searchInput.value);
});

updateStats();
renderKeywords();
renderHistory();
