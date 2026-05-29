const apiKey = process.env.ZHIPU_API_KEY || "YOUR_ZHIPU_API_KEY";

async function test() {
  const response = await fetch("https://open.bigmodel.cn/api/paas/v4/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${apiKey}`
    },
    body: JSON.stringify({
      model: "glm-4-flash",
      messages: [{ role: "user", content: "Hello" }]
    })
  });
  
  const text = await response.text();
  console.log(response.status, text);
}

test();
