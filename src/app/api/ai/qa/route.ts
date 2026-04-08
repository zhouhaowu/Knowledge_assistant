import { NextResponse } from "next/server";

interface Citation {
  title: string;
  snippet: string;
  sourceUrl?: string;
}

const normalizeBaseUrl = (baseUrl?: string) =>
  (baseUrl || "https://api.openai.com/v1")
    .replace(/\/$/, "")
    .replace(/\/chat\/completions$/i, "")
    .replace(/\/embeddings$/i, "");

export async function POST(req: Request) {
  try {
    const { apiKey, model, baseUrl, question, citations } = (await req.json()) as {
      apiKey?: string;
      model?: string;
      baseUrl?: string;
      question?: string;
      citations?: Citation[];
    };

    if (!apiKey || !model || !question) {
      return NextResponse.json({ message: "参数缺失" }, { status: 400 });
    }

    const endpoint = `${normalizeBaseUrl(baseUrl)}/chat/completions`;

    const evidence = (citations || [])
      .map((c, i) => `${i + 1}. 标题：${c.title}\n片段：${c.snippet}${c.sourceUrl ? `\n链接：${c.sourceUrl}` : ""}`)
      .join("\n\n");

    const completionRes = await fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        temperature: 0.3,
        messages: [
          {
            role: "system",
            content:
              "你是个人知识库问答助手。你必须仅基于给定证据回答，输出中文。回答结构：先给结论，再给3条行动建议。若证据不足请明确说明信息不足。",
          },
          {
            role: "user",
            content: `问题：${question}\n\n证据：\n${evidence || "无"}\n\n请在回答中引用证据序号。`,
          },
        ],
      }),
    });

    if (!completionRes.ok) {
      const errText = await completionRes.text();
      return NextResponse.json(
        {
          message: errText || "外部模型调用失败",
          hint: "请检查对话模型名、Base URL 与 Key 权限。",
          upstreamStatus: completionRes.status,
        },
        { status: completionRes.status || 502 },
      );
    }

    const result = (await completionRes.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };

    const answer = result.choices?.[0]?.message?.content?.trim() || "信息不足，暂无法给出可靠结论。";
    return NextResponse.json({ answer });
  } catch (error) {
    return NextResponse.json(
      { message: error instanceof Error ? error.message : "服务异常" },
      { status: 500 },
    );
  }
}
