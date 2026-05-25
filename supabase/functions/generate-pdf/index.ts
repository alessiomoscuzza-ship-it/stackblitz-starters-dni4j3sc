import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

interface PDFRequest {
  type: 'analysis' | 'quote' | 'site_survey';
  customerId: string;
  quoteId?: string;
  html: string;
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, {
      status: 200,
      headers: corsHeaders,
    });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const token = authHeader.replace("Bearer ", "");
    const { data: { user }, error: userError } = await supabase.auth.getUser(token);

    if (userError || !user) {
      return new Response(JSON.stringify({ error: "Invalid token" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const { type, customerId, quoteId, html }: PDFRequest = await req.json();

    if (!type || !customerId || !html) {
      return new Response(JSON.stringify({ error: "Missing required fields" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const timestamp = new Date().getTime();
    const fileName = `${user.id}/${type}-${customerId}-${timestamp}.html`;

    const { error: uploadError } = await supabase.storage
      .from('pdfs')
      .upload(fileName, html, {
        contentType: 'text/html',
        upsert: false,
      });

    if (uploadError) {
      console.error('Upload error:', uploadError);
      return new Response(JSON.stringify({ error: "Failed to upload PDF" }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const { data: { publicUrl } } = supabase.storage
      .from('pdfs')
      .getPublicUrl(fileName);

    if (type === 'analysis' && quoteId) {
      await supabase
        .from('quotes')
        .update({
          analysis_pdf_url: publicUrl,
          analysis_pdf_generated_at: new Date().toISOString(),
        })
        .eq('id', quoteId)
        .eq('user_id', user.id);
    } else if (type === 'quote' && quoteId) {
      await supabase
        .from('quotes')
        .update({
          quote_pdf_url: publicUrl,
          quote_pdf_generated_at: new Date().toISOString(),
        })
        .eq('id', quoteId)
        .eq('user_id', user.id);
    } else if (type === 'site_survey') {
      await supabase
        .from('site_surveys')
        .update({
          pdf_url: publicUrl,
          pdf_generated_at: new Date().toISOString(),
        })
        .eq('customer_id', customerId)
        .eq('user_id', user.id);
    }

    return new Response(
      JSON.stringify({
        success: true,
        url: publicUrl,
        fileName
      }),
      {
        headers: {
          ...corsHeaders,
          "Content-Type": "application/json",
        },
      }
    );

  } catch (error) {
    console.error('Error:', error);
    return new Response(
      JSON.stringify({ error: error.message || "Internal server error" }),
      {
        status: 500,
        headers: {
          ...corsHeaders,
          "Content-Type": "application/json",
        },
      }
    );
  }
});
