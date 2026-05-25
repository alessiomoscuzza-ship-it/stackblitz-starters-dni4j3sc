import "jsr:@supabase/functions-js/edge-runtime.d.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

const PVGIS_API_BASE = "https://re.jrc.ec.europa.eu/api/v5_3/PVcalc";
const TTL_SECONDS = 60 * 60 * 24; // 24h cache

function normalize(n: number, digits = 5): number {
  return Number(n.toFixed(digits));
}

async function fetchWithRetry(url: string, maxRetries = 5): Promise<Response> {
  let wait = 500;

  for (let i = 0; i <= maxRetries; i++) {
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 25000);

      const response = await fetch(url, {
        headers: {
          "User-Agent": "PVPlannerPro/1.0",
          "Accept": "application/json",
        },
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      if (response.ok) {
        console.log(`✅ PVGIS success on attempt ${i + 1}`);
        return response;
      }

      // Retry on rate limit or overload
      if (response.status === 429 || response.status === 529) {
        console.warn(`⚠️ PVGIS ${response.status} on attempt ${i + 1}, retrying in ${wait}ms...`);
        await new Promise((resolve) => setTimeout(resolve, wait));
        wait = Math.min(wait * 2, 3000);
        continue;
      }

      // Hard error - don't retry
      const errorText = await response.text();
      console.error(`❌ PVGIS hard error ${response.status}:`, errorText);
      throw new Error(`PVGIS API error ${response.status}: ${errorText}`);
    } catch (error) {
      const isDnsError = error instanceof Error &&
        (error.message.includes("dns") ||
         error.message.includes("Name or service not known") ||
         error.message.includes("lookup") ||
         error.message.includes("ENOTFOUND"));

      if (i === maxRetries) {
        console.error(`❌ Final attempt failed:`, error);
        throw error;
      }

      if (isDnsError) {
        console.warn(`⚠️ DNS error on attempt ${i + 1}, retrying in ${wait}ms...`);
      } else {
        console.warn(`⚠️ Network error on attempt ${i + 1}, retrying in ${wait}ms...`);
      }

      await new Promise((resolve) => setTimeout(resolve, wait));
      wait = Math.min(wait * 2, 3000);
    }
  }

  throw new Error("PVGIS overloaded, retry later");
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, {
      status: 200,
      headers: corsHeaders,
    });
  }

  try {
    const url = new URL(req.url);
    const params = url.searchParams;

    // Get and normalize parameters
    const latRaw = params.get("lat");
    const lonRaw = params.get("lon");
    const angleRaw = params.get("angle");
    const aspectRaw = params.get("aspect");

    if (!latRaw || !lonRaw || !angleRaw || !aspectRaw) {
      return new Response(
        JSON.stringify({ error: "Missing required parameters: lat, lon, angle, aspect" }),
        {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    // Normalize for better cache hits
    const lat = normalize(Number(latRaw), 5);
    const lon = normalize(Number(lonRaw), 5);
    const peakpower = Number(params.get("peakpower") || "1");
    const loss = params.get("loss") || "0"; // Always 0 as per your logic
    const angle = Math.round(Number(angleRaw));
    const aspect = Math.round(Number(aspectRaw));
    const usehorizon = params.get("usehorizon") || "1";
    const raddatabase = params.get("raddatabase") || "PVGIS-SARAH3"; // Europe default

    // Build PVGIS URL
    const pvgisUrl = new URL(PVGIS_API_BASE);
    pvgisUrl.searchParams.append("lat", String(lat));
    pvgisUrl.searchParams.append("lon", String(lon));
    pvgisUrl.searchParams.append("peakpower", String(peakpower));
    pvgisUrl.searchParams.append("loss", loss);
    pvgisUrl.searchParams.append("angle", String(angle));
    pvgisUrl.searchParams.append("aspect", String(aspect));
    pvgisUrl.searchParams.append("usehorizon", usehorizon);
    pvgisUrl.searchParams.append("raddatabase", raddatabase);
    pvgisUrl.searchParams.append("outputformat", "json");

    console.log("🌐 Calling PVGIS:", pvgisUrl.toString());

    // Fetch with retry logic
    const pvgisResponse = await fetchWithRetry(pvgisUrl.toString());
    const data = await pvgisResponse.json();

    console.log("✅ PVGIS data received successfully");

    return new Response(JSON.stringify(data), {
      status: 200,
      headers: {
        ...corsHeaders,
        "Content-Type": "application/json",
        "Cache-Control": `public, s-maxage=${TTL_SECONDS}, max-age=${TTL_SECONDS}`,
      },
    });
  } catch (error) {
    console.error("❌ Proxy error:", error);
    return new Response(
      JSON.stringify({
        error: "Failed to fetch PVGIS data",
        details: error instanceof Error ? error.message : String(error),
      }),
      {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  }
});