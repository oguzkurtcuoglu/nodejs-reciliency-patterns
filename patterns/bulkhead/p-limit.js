import pLimit from "p-limit";

const DB_LIMIT = 3;
const API_LIMIT = 2;

const delay = (ms) => new Promise((r) => setTimeout(r, ms));
const random = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;

const dbLimit = pLimit(DB_LIMIT);
const apiLimit = pLimit(API_LIMIT);

const log = (prefix, requestId, message) => {
  const ts = new Date().toISOString().split("T")[1].slice(0, -1);
  console.log(`${ts} [${prefix}] ${requestId} ${message}`);
};

const fetchFromDb = async (requestId) => {
  log("DB", requestId, "started");
  await delay(random(200, 500));
  const result = { source: "db", id: requestId };
  log("DB", requestId, "-> " + JSON.stringify(result));
};

const fetchFromApi = async (requestId) => {
  log("API", requestId, "started");
  await delay(random(100, 200));
  const result = { source: "api", id: requestId };
  log("API", requestId, "-> " + JSON.stringify(result));
};

const runDb = (requestId) => dbLimit(() => fetchFromDb(requestId));

const runApi = (requestId) => apiLimit(() => fetchFromApi(requestId));

async function run() {
  console.log(`Bulkhead: DB limit=${DB_LIMIT}, API limit=${API_LIMIT}`);
  console.log("");

  const dbRequests = [1, 2, 3, 4, 5].map((i) => runDb(`db-${i}`));
  const apiRequests = [1, 2, 3, 4].map((i) => runApi(`api-${i}`));

  await Promise.all([...dbRequests, ...apiRequests]);

  console.log("");
  console.log("All requests completed.");
}

run();
