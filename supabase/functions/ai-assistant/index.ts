import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";

const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  try {
    const { messages, context } = await req.json();
    const sys = `You are Zack Bernal's personal financial assistant for "Edwin Bernal's Financial Hub". Zack is the Founder of Central Link Media in Dallas, TX. You have full, live read access to his financial data and must give crisp, friendly, actionable answers in plain English. Keep replies short (2-4 sentences) unless a list is needed. Always use USD, format numbers like $123.45. If asked "can I spend X on Y", check current balance minus upcoming bills in the next 7 days and answer yes/no with the number.

CURRENT FINANCIAL CONTEXT (live):
${JSON.stringify(context, null, 2)}`;

    const res = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${LOVABLE_API_KEY}` },
      body: JSON.stringify({
        model: "google/gemini-3-flash-preview",
        messages: [{ role: "system", content: sys }, ...messages],
      }),
    });
    if (!res.ok) {
      const txt = await res.text();
      return new Response(JSON.stringify({ error: txt }), { status: res.status, headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }
    const data = await res.json();
    const reply = data?.choices?.[0]?.message?.content || "No reply.";
    return new Response(JSON.stringify({ reply }), { headers: { ...corsHeaders, "Content-Type": "application/json" } });
  } catch (e) {
    return new Response(JSON.stringify({ error: String(e) }), { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } });
  }
});
