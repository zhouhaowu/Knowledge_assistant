import { NextResponse } from "next/server";

const safeJsonParse = (text: string) => {
  try {
    return JSON.parse(text);
  } catch {
    const match = text.match(/\{[\s\S]*\}/);
    if (!match) throw new Error("模型返回非 JSON");
    return JSON.parse(match[0]);
  }
};

const normalizeBaseUrl = (baseUrl?: string) =>
  (baseUrl || "https://api.openai.com/v1")
    .replace(/\/$/, "")
    .replace(/\/chat\/completions$/i, "")
    .replace(/\/embeddings$/i, "");

export async function POST(req: Request) {
  try {
    const { apiKey, model, baseUrl, content } = (await req.json()) as {
      apiKey?: string;
      model?: string;
      baseUrl?: string;
      content?: string;
    };

    if (!apiKey || !model || !content) {
      return NextResponse.json({ message: "参数缺失" }, { status: 400 });
    }

    const endpoint = `${normalizeBaseUrl(baseUrl)}/chat/completions`;

    const completionRes = await fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        temperature: 0.2,
        messages: [
          {
            role: "system",
            content:
              "你是知识整理助手。请只输出 JSON，不要输出额外文字。JSON 结构为 {summaryShort:string,summaryBullets:string[],autoTags:string[]}，其中 autoTags 3~8 个。",
          },
          {
            role: "user",
            content: `请整理以下内容：\n${content}`,
          },
        ],
      }),
    });

    if (!completionRes.ok) {
      const errText = await completionRes.text();
      return NextResponse.json(
        {
          message: errText || "外部模型调用失败",
          hint: "请检查模型名、Base URL 与 Key 权限。",
          upstreamStatus: completionRes.status,
        },
        { status: completionRes.status || 502 },
      );
    }

    const result = (await completionRes.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };

    const contentText = result.choices?.[0]?.message?.content || "";
    const parsed = safeJsonParse(contentText);

    return NextResponse.json({
      summaryShort: String(parsed.summaryShort || "暂无摘要"),
      summaryBullets: Array.isArray(parsed.summaryBullets) ? parsed.summaryBullets.map(String).slice(0, 6) : [],
      autoTags: Array.isArray(parsed.autoTags) ? parsed.autoTags.map(String).slice(0, 8) : [],
    });
  } catch (error) {
    return NextResponse.json(
      { message: error instanceof Error ? error.message : "服务异常" },
      { status: 500 },
    );
  }
}
