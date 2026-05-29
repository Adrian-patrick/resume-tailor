const apiKey = process.env.ZHIPU_API_KEY || "YOUR_ZHIPU_API_KEY";

async function test(modelName) {
  try {
    const res = await fetch('https://ollama.com/api/chat', {
      method: "POST",
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        model: modelName,
        messages: [{ role: "user", content: "Hello" }]
      })
    });
    console.log(modelName, res.status, await res.text());
  } catch (e) {
    console.log("Error:", e);
  }
}

test("deepseek-v4-pro");
test("deepseek-v4-flash");
test("qwen3-coder:480b");
