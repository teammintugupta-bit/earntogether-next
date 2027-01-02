// No SMS provider is configured yet. This is the one place to wire one up —
// e.g. Twilio, MSG91, or any provider with an HTTP API — by reading its API
// key from an env var and making the real call here. Until that's done,
// this stub just logs server-side so OTPs never actually reach a phone,
// which is why "require_signup_otp" in Settings defaults to off: turning it
// on before wiring a real provider would lock real users out of signup.
export async function sendSms(phone: string, message: string): Promise<{ ok: boolean; simulated: boolean }> {
  if (process.env.SMS_PROVIDER_API_KEY) {
    // TODO: call your SMS provider's API here using process.env.SMS_PROVIDER_API_KEY.
    // Left unimplemented since no provider has been chosen/configured yet.
  }
  console.log(`[sms:simulated] to=${phone} message="${message}"`);
  return { ok: true, simulated: true };
}
