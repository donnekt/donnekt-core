import { createSign, createVerify } from "crypto";
import { readFileSync } from "fs";

let privateKey = null;

function loadPrivateKey() {
  if (privateKey) return privateKey;
  const keyPath = process.env.SIGNING_KEY_PATH;
  if (!keyPath) throw new Error("SIGNING_KEY_PATH not set");
  try {
    privateKey = readFileSync(keyPath, "utf8");
    return privateKey;
  } catch {
    throw new Error(`Cannot read signing key at ${keyPath}`);
  }
}

export function signCertificate(payload) {
  const key = loadPrivateKey();
  const signer = createSign("RSA-PSS-SHA256");
  signer.update(JSON.stringify(payload));
  signer.end();
  return signer.sign({ key, padding: 8, saltLength: 32 }, "base64");
}

export function verifyCertificateSignature(payload, signature, publicKeyPem) {
  try {
    const verifier = createVerify("RSA-PSS-SHA256");
    verifier.update(JSON.stringify(payload));
    verifier.end();
    return verifier.verify(
      { key: publicKeyPem, padding: 8, saltLength: 32 },
      signature,
      "base64",
    );
  } catch {
    return false;
  }
}
