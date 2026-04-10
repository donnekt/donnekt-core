import axios from "axios";

const HOST = process.env.PAYMENT_HOST;
const USER = process.env.PAYMENT_USERNAME;
const PASS = process.env.PAYMENT_PARTNER_PASS;
const ACCOUNT = process.env.PAYMENT_ACCOUNT_NO;
const CALLBACK = process.env.PAYMENT_CALLBACK_URL;

const STATUS_MAP = {
  200: "SUCCESS",
  201: "PENDING",
  400: "FAILED",
  401: "FAILED",
  500: "FAILED",
};

function mapStatus(code) {
  return STATUS_MAP[code] || "FAILED";
}

export async function requestPayment({
  phone,
  amount,
  transactionId,
  callbackUrl,
}) {
  const response = await axios.post(
    `https://${HOST}/api/v1/requestpayment`,
    {
      username: USER,
      timestamp: Date.now().toString(),
      amount: amount.toString(),
      password: PASS,
      mobilephone: phone,
      requesttransactionid: transactionId,
      callbackurl: callbackUrl || CALLBACK,
      accountno: ACCOUNT,
    },
    { headers: { "Content-Type": "application/json" } },
  );

  return {
    gatewayCode: response.data.responsecode,
    gatewayMessage: response.data.responsemessage,
    gatewayTransactionId: response.data.requesttransactionid,
    status: mapStatus(response.data.responsecode),
    raw: response.data,
  };
}

export async function checkStatus(transactionId) {
  const response = await axios.post(
    `https://${HOST}/api/v1/gettransactionstatus`,
    {
      username: USER,
      password: PASS,
      requesttransactionid: transactionId,
      accountno: ACCOUNT,
    },
    { headers: { "Content-Type": "application/json" } },
  );

  return {
    status: mapStatus(response.data.responsecode),
    gatewayCode: response.data.responsecode,
    gatewayMessage: response.data.responsemessage,
    raw: response.data,
  };
}

export async function getBalance() {
  const response = await axios.post(
    `https://${HOST}/api/v1/getbalance`,
    { username: USER, password: PASS, accountno: ACCOUNT },
    { headers: { "Content-Type": "application/json" } },
  );

  return {
    balance: response.data.balance,
    gatewayCode: response.data.responsecode,
    raw: response.data,
  };
}
