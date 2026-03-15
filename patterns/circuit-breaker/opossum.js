import CircuitBreaker from "opossum";

const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const random = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;

const fetchExternalData = async (requestId) => {
  const currentSecond = new Date().getSeconds();
  const isFail =
    (currentSecond >= 20 && currentSecond < 30) ||
    (currentSecond >= 50 && currentSecond < 60);
  await delay(random(30, 70));
  if (isFail) {
    console.log(`${requestId} Service temporarily unavailable`);
    throw new Error("Service temporarily unavailable");
  }
  console.log(`${requestId} Service available`);
  return { message: "Service available" };
};

const breaker = new CircuitBreaker(fetchExternalData, {
  timeout: 3000,
  errorThresholdPercentage: 50,
  resetTimeout: 5000,
});

breaker.fallback(() => ({ message: "breaker fallback" }));

breaker.on("open", () => console.log("Circuit OPEN"));
breaker.on("halfOpen", () => console.log("Circuit HALF-OPEN"));
breaker.on("close", () => console.log("Circuit CLOSED"));

async function run() {
  while (true) {
    const requestId = Date.now();
    breaker
      .fire(requestId)
      .then((response) =>
        console.log(requestId + " -> [response]:" + response.message),
      )
      .catch((error) =>
        console.log(requestId + " -> [error]:" + error.message),
      );
    await delay(random(100, 200));
  }
}

run().catch(console.error);
