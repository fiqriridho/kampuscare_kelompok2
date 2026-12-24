const token = process.argv[2];
const title = process.argv[3] || "Uji Remote Push KampusCare";
const body =
  process.argv[4] || "Pesan pengujian dikirim dari scripts/send-test-push.mjs";
const screen = process.argv[5] || "/lacak-pelaporan";

if (!token) {
  console.error(
    'Pemakaian: node scripts/send-test-push.mjs "ExponentPushToken[...]" [judul] [pesan] [screen]'
  );
  process.exit(1);
}

const response = await fetch("https://exp.host/--/api/v2/push/send", {
  method: "POST",
  headers: {
    Accept: "application/json",
    "Accept-encoding": "gzip, deflate",
    "Content-Type": "application/json",
  },
  body: JSON.stringify({
    to: token,
    sound: "default",
    title,
    body,
    channelId: "kampuscare-push",
    data: { screen },
  }),
});

const text = await response.text();
console.log(`HTTP ${response.status}`);
console.log(text);
if (!response.ok) process.exit(1);
