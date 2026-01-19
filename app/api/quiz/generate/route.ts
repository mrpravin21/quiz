import { quizModel } from "@/lib/gemini";
import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

// We need a server-side supabase client to fetch user history
const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

export async function POST(req: Request) {
  try {
    const { userLevel, userId, category = "General Knowledge" } = await req.json();

    // 1. Validate input
    if (!userId) return NextResponse.json({ error: "User ID required" }, { status: 400 });

    // 2. Fetch User's Topic History from Supabase
    const { data: profile } = await supabase
      .from('profiles')
      .select('last_topics')
      .eq('id', userId)
      .single();

    const history = profile?.last_topics || "No previous history";

    // 3. Enhanced Prompt with "Avoidance Logic" & Category
    // We tell the AI what the user already knows so it picks NEW topics
    const prompt = `
      CONTEXT: Generate a 5-question challenge for an elite user.
      TOPIC CATEGORY: ${category}
      USER LEVEL: ${userLevel} (1=Novice, 10=Master)
      PREVIOUS TOPICS TO AVOID: ${history}
      
      INSTRUCTION:
      - Pick 5 NEW sub-topics within "${category}".
      - Ensure questions are logically distinct from the avoided topics.
      - If Level > 5, make the questions focus on obscurities, deep lore, or technical specifics.
      - Format strictly as a JSON array.
    `;

    const result = await quizModel.generateContent(prompt);

    if (!result.response) {
      throw new Error("Gemini returned an empty response.");
    }

    const text = result.response.text();
    const cleanJson = text.replace(/```json|```/g, "").trim();

    let data;
    try {
      data = JSON.parse(cleanJson);
    } catch (parseError) {
      console.error("JSON parse error:", text.substring(0, 200));
      throw new Error("AI returned malformed JSON structure.");
    }

    // 4. Validate question structure
    const isValid = Array.isArray(data) && data.every((q: any) =>
      typeof q.question === 'string' &&
      Array.isArray(q.options) &&
      q.options.length === 4 &&
      typeof q.correctAnswerIndex === 'number'
    );

    if (!isValid) throw new Error("Invalid question structure from AI.");

    return NextResponse.json(data);

  } catch (error: any) {
    console.error("--- BACKEND CRASH LOG ---");
    console.error("Message:", error.message);

    return NextResponse.json(
      { error: "Cypher system failure", details: error.message },
      { status: 500 }
    );
  }
}