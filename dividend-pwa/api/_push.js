import webpush from "web-push";

let ready = false;
function configure() {
  if (ready) return;
  const pub = process.env.VAPID_PUBLIC_KEY;
  const priv = process.env.VAPID_PRIVATE_KEY;
  const subject = process.env.VAPID_SUBJECT || "mailto:owner@example.com";
  if (!pub || !priv) throw new Error("Missing VAPID_PUBLIC_KEY / VAPID_PRIVATE_KEY (run: npx web-push generate-vapid-keys)");
  webpush.setVapidDetails(subject, pub, priv);
  ready = true;
}

// Sends a push; throws on failure. Caller handles 404/410 (dead subscription) cleanup.
export async function sendPush(subscription, payload) {
  configure();
  return webpush.sendNotification(subscription, JSON.stringify(payload));
}
