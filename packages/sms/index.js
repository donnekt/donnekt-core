import axios from "axios";
import qs from "qs";

const BASE = process.env.SMS_BASE_URL;
const USER = process.env.SMS_USERNAME;
const PASS = process.env.SMS_PASSWORD;
const SENDER = process.env.SMS_SENDER_ID || "InConnect";

export async function sendSms(to, message) {
  const payload = qs.stringify({
    username: USER,
    password: PASS,
    to,
    from: SENDER,
    message,
    action: "send-sms",
  });

  const response = await axios.post(`${BASE}/index.php/api/json`, payload, {
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
  });

  return response.data;
}
