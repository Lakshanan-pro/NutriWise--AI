import { createClient } from "@supabase/supabase-js";
import * as push from "web-push";
import { due } from "../../reminders";
const e = process.env;
export async function GET(req: Request) {
  if (
    !e.CRON_SECRET ||
    req.headers.get("authorization") !== "Bearer " + e.CRON_SECRET
  )
    return new Response(null, { status: 401 });
  let db = createClient(
    e.NEXT_PUBLIC_SUPABASE_URL!,
    e.SUPABASE_SERVICE_ROLE_KEY!,
  );
  push.setVapidDetails(
    e.VAPID_CONTACT!,
    e.NEXT_PUBLIC_VAPID!,
    e.VAPID_PRIVATE!,
  );
  let sent = 0,
    failed = 0;
  for (let start = 0; ; start += 100) {
    let { data, error } = await db
      .from("journals")
      .select("data")
      .order("id")
      .range(start, start + 99);
    if (error) return new Response(null, { status: 500 });
    for (let { data: s } of data) {
      try {
        let { push: sub, zone } = s.profile;
        if (!sub) continue;
        let u = new URL(sub.endpoint);
        if (
          u.protocol !== "https:" ||
          u.port ||
          !/(^|\.)(fcm\.googleapis\.com|push\.apple\.com|push\.services\.mozilla\.com|notify\.windows\.com)$/.test(
            u.hostname,
          )
        )
          continue;
        let messages = due(
          s,
          new Date(new Date().toLocaleString("en-US", { timeZone: zone })),
        );
        if (messages.length) {
          await push.sendNotification(sub, messages.join(" "));
          sent++;
        }
      } catch {
        failed++;
      }
    }
    if (data.length < 100) break;
  }
  return Response.json({ sent, failed });
}
