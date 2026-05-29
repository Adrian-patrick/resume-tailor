const apiKey = process.env.ZHIPU_API_KEY || "YOUR_ZHIPU_API_KEY";

async function test() {
  try {
    const res = await fetch('https://ollama.com/api/tags', {
      headers: {
        'Authorization': `Bearer ${apiKey}`
      }
    });
    console.log(res.status, await res.text());
  } catch (e) {
    console.log("Error:", e);
  }
}

test();
