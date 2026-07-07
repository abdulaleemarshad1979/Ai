import { GoogleGenAI } from "@google/genai";
import { LocalDB } from "./db";

export class LLMClient {
  /**
   * Complete a prompt using the configured model for the given role.
   * If a third-party key is missing, it gracefully falls back to Gemini.
   */
  static async complete(
    role: string,
    prompt: string,
    systemInstruction: string = "You are a helpful assistant.",
    logsCallback?: (log: string) => void
  ): Promise<{ text: string; costUsd: number; modelUsed: string }> {
    const rules = LocalDB.getRoutingRules();
    const keys = LocalDB.getAPIKeys();
    
    let rule = rules[role];
    if (!rule) {
      rule = { role: role as any, provider: "gemini", model: "gemini-3.5-flash" };
    }

    let provider = rule.provider;
    let model = rule.model;

    // Check key availability and fall back to Gemini if necessary
    if (provider === "openai" && !keys.openaiKey) {
      const msg = `⚠️ OpenAI key not configured for role "${role}". Falling back to Gemini (gemini-3.1-pro-preview)...`;
      console.warn(msg);
      logsCallback?.(msg);
      provider = "gemini";
      model = "gemini-3.1-pro-preview";
    } else if (provider === "anthropic" && !keys.anthropicKey) {
      const msg = `⚠️ Anthropic key not configured for role "${role}". Falling back to Gemini (gemini-3.1-pro-preview)...`;
      console.warn(msg);
      logsCallback?.(msg);
      provider = "gemini";
      model = "gemini-3.1-pro-preview";
    }

    logsCallback?.(`🤖 Dispatching task to provider [${provider.toUpperCase()}] using model [${model}]`);

    const startTime = Date.now();
    let text = "";
    let estimatedCost = 0;

    try {
      if (provider === "gemini") {
        // Initialize GoogleGenAI server-side with key
        const apiKey = keys.geminiKey || process.env.GEMINI_API_KEY;
        if (!apiKey) {
          throw new Error("Gemini API key is not configured. Please supply GEMINI_API_KEY.");
        }

        const ai = new GoogleGenAI({
          apiKey,
          httpOptions: {
            headers: {
              "User-Agent": "aistudio-build",
            },
          },
        });

        const response = await ai.models.generateContent({
          model: model,
          contents: prompt,
          config: {
            systemInstruction,
            temperature: 0.2,
          },
        });

        text = response.text || "";
        // Simple cost calculation based on characters as an approximation of tokens
        const charCount = (prompt.length + text.length);
        estimatedCost = (charCount / 4) * 0.00000015; // ~$0.15 per million tokens equivalent
      } 
      else if (provider === "openai") {
        const response = await fetch("https://api.openai.com/v1/chat/completions", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${keys.openaiKey}`,
          },
          body: JSON.stringify({
            model: model,
            messages: [
              { role: "system", content: systemInstruction },
              { role: "user", content: prompt },
            ],
            temperature: 0.2,
          }),
        });

        if (!response.ok) {
          const errText = await response.text();
          throw new Error(`OpenAI API returned status ${response.status}: ${errText}`);
        }

        const data = await response.json();
        text = data.choices?.[0]?.message?.content || "";
        const inputTokens = data.usage?.prompt_tokens || 0;
        const outputTokens = data.usage?.completion_tokens || 0;
        estimatedCost = (inputTokens * 0.0000025) + (outputTokens * 0.000010); // GPT-4o typical prices
      } 
      else if (provider === "anthropic") {
        const response = await fetch("https://api.anthropic.com/v1/messages", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-api-key": keys.anthropicKey,
            "anthropic-version": "2023-06-01",
          },
          body: JSON.stringify({
            model: model,
            system: systemInstruction,
            messages: [{ role: "user", content: prompt }],
            max_tokens: 4000,
            temperature: 0.2,
          }),
        });

        if (!response.ok) {
          const errText = await response.text();
          throw new Error(`Anthropic API returned status ${response.status}: ${errText}`);
        }

        const data = await response.json();
        text = data.content?.[0]?.text || "";
        const inputTokens = data.usage?.input_tokens || 0;
        const outputTokens = data.usage?.output_tokens || 0;
        estimatedCost = (inputTokens * 0.000003) + (outputTokens * 0.000015); // Claude 3.5 typical prices
      } 
      else if (provider === "ollama") {
        const response = await fetch(`${keys.ollamaUrl}/api/generate`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            model: model,
            prompt: `${systemInstruction}\n\nTask prompt:\n${prompt}`,
            stream: false,
            options: {
              temperature: 0.2,
            },
          }),
        });

        if (!response.ok) {
          throw new Error(`Ollama returned status ${response.status}`);
        }

        const data = await response.json();
        text = data.response || "";
        estimatedCost = 0; // Ollama is local, so free!
      } 
      else {
        throw new Error(`Unsupported provider: ${provider}`);
      }

      const duration = ((Date.now() - startTime) / 1000).toFixed(1);
      logsCallback?.(`✅ Completed task in ${duration}s. Estimated cost: $${estimatedCost.toFixed(6)}`);
      return { text, costUsd: estimatedCost, modelUsed: `${provider}:${model}` };
    } catch (error: any) {
      const duration = ((Date.now() - startTime) / 1000).toFixed(1);
      const errMsg = `❌ Error with provider [${provider.toUpperCase()}] after ${duration}s: ${error.message}`;
      console.error(errMsg);
      logsCallback?.(errMsg);
      throw error;
    }
  }
}
