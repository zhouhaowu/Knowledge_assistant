import { NextResponse } from "next/server";

const normalizeBaseUrl = (baseUrl?: string) =>
  (baseUrl || "https://api.openai.com/v1")
    .replace(/\/$/, "")
    .replace(/\/chat\/completions$/i, "")
    .replace(/\/embeddings$/i, "");

export async function POST(req: Request) {
  try {
    const { apiKey, model, baseUrl, input } = (await req.json()) as {
      apiKey?: string;
      model?: string;
      baseUrl?: string;
      input?: string;
    };

    if (!apiKey || !model || !input) {
      return NextResponse.json({ message: "参数缺失" }, { status: 400 });
    }

    const endpoint = `${normalizeBaseUrl(baseUrl)}/embeddings`;

    const embeddingRes = await fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({ model, input }),
    });

    if (!embeddingRes.ok) {
      const errText = await embeddingRes.text();
      return NextResponse.json(
        {
          message: errText || "外部 embedding 调用失败",
          hint: "请检查 Base URL、Embedding 模型名、Key 权限与额度。部分供应商不支持 /embeddings 接口。",
          upstreamStatus: embeddingRes.status,
        },
        { status: embeddingRes.status || 502 },
      );
    }

    const result = (await embeddingRes.json()) as {
      data?: Array<{ embedding?: number[] }>;
    };

    const embedding = result.data?.[0]?.embedding;
    if (!embedding || !Array.isArray(embedding)) {
      return NextResponse.json({ message: "embedding 响应无效" }, { status: 500 });
    }

    return NextResponse.json({ embedding });
  } catch (error) {
    return NextResponse.json(
      { message: error instanceof Error ? error.message : "服务异常" },
      { status: 500 },
    );
  }
}
