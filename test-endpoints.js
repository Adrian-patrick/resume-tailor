const apiKey = process.env.ZHIPU_API_KEY || "YOUR_ZHIPU_API_KEY";

const endpoints = [
  { url: "https://api.openai.com/v1/chat/completions", name: "OpenAI" },
  { url: "https://api.groq.com/openai/v1/chat/completions", name: "Groq" },
  { url: "https://api.together.xyz/v1/chat/completions", name: "Together" },
  { url: "https://api.deepseek.com/v1/chat/completions", name: "DeepSeek" },
  { url: "https://api.siliconflow.cn/v1/chat/completions", name: "SiliconFlow" },
  { url: "https://api.moonshot.cn/v1/chat/completions", name: "Moonshot" },
  { url: "https://dashscope.aliyuncs.com/compatible-mode/v1/chat/completions", name: "Qwen/Dashscope" }
];

async function testAll() {
  for (const ep of endpoints) {
    try {
      const response = await fetch(ep.url, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${apiKey}`
        },
        body: JSON.stringify({
          model: "gpt-3.5-turbo",
          messages: [{ role: "user", content: "Hello" }]
        })
      });
      const text = await response.text();
      console.log(ep.name, response.status, text.substring(0, 100));
    } catch (e) {
      console.log(ep.name, "Error");
    }
  }
}

testAll();
