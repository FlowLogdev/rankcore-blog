import { timingSafeEqual } from "node:crypto";

const coursesUrl = "https://blog.rankcore.ai/courses";
const support = "Need help with a RankCore ebook, course, or membership? Email support@rankcore.ai.";

type TelegramUpdate = {
  message?: { chat?: { id?: number; type?: string }; text?: string };
  callback_query?: { id?: string; data?: string };
};

export async function POST(request: Request) {
  const secret = process.env.TELEGRAM_WEBHOOK_SECRET;
  if (!secret) return new Response(null, { status: 503 });

  const received = Buffer.from(request.headers.get("x-telegram-bot-api-secret-token") ?? "");
  const expected = Buffer.from(secret);
  if (received.length !== expected.length || !timingSafeEqual(received, expected)) {
    return new Response(null, { status: 401 });
  }

  const update: TelegramUpdate | null = await request.json().catch(() => null);
  if (update?.callback_query?.data === "help" && typeof update.callback_query.id === "string") {
    return Response.json({
      method: "answerCallbackQuery",
      callback_query_id: update.callback_query.id,
      text: support,
      show_alert: true,
    });
  }

  const message = update?.message;
  if (message?.chat?.type !== "private" || !Number.isSafeInteger(message.chat.id)) {
    return new Response(null, { status: 200 });
  }

  const command = message.text?.match(/^\/(start|help)(?:@RankCore_bot)?(?:\s|$)/i)?.[1]?.toLowerCase();
  if (command === "help") {
    return Response.json({ method: "sendMessage", chat_id: message.chat.id, text: support });
  }
  if (command !== "start") return new Response(null, { status: 200 });

  const channelUrl = process.env.TELEGRAM_CHANNEL_URL?.trim();
  const buttons = [
    [{ text: "Browse Ebooks", url: coursesUrl }],
    [{ text: "Get Help", callback_data: "help" }],
  ];
  if (channelUrl) buttons.unshift([{ text: "Join Channel", url: channelUrl }]);

  return Response.json({
    method: "sendMessage",
    chat_id: message.chat.id,
    text: "Welcome to RankCore AI! Explore ebooks and courses on Linux, cloud, DevOps, and AI.",
    reply_markup: { inline_keyboard: buttons },
  });
}
