import { BeginPasskeyRegistration, FinishPasskeyRegistration } from './Fetcher'

// isSecureContext is false on plain http:// (anything other than localhost),
// even on a private LAN - WebAuthn is unavailable there regardless of whether
// the PublicKeyCredential API object itself exists, so check both rather than
// let the UI offer something that will just fail when tapped.
export const isPasskeySupported = () =>
  typeof window !== 'undefined' &&
  window.isSecureContext &&
  !!window.PublicKeyCredential &&
  !!window.PublicKeyCredential.parseCreationOptionsFromJSON

// A cosmetic default label only - the user can rename it right away from the
// passkeys list. navigator.userAgentData isn't available everywhere, so this
// is a best-effort guess, not a reliable device fingerprint.
export const guessDeviceName = () => {
  const ua = navigator.userAgent || ''
  if (/iphone/i.test(ua)) return 'iPhone'
  if (/ipad/i.test(ua)) return 'iPad'
  if (/android/i.test(ua)) return 'Android device'
  if (/macintosh/i.test(ua)) return 'Mac'
  if (/windows/i.test(ua)) return 'Windows device'
  return 'Passkey'
}

// Runs the full registration ceremony: begin -> browser/OS prompt -> finish.
// Throws on failure. A thrown error with name 'NotAllowedError' means the
// user simply cancelled the OS prompt - callers should treat that as a
// silent no-op rather than a real error.
export const registerPasskey = async (name = guessDeviceName()) => {
  const beginResp = await BeginPasskeyRegistration()
  if (!beginResp.ok) {
    throw new Error('Failed to start passkey registration')
  }
  const beginData = await beginResp.json()
  const creationOptions =
    window.PublicKeyCredential.parseCreationOptionsFromJSON(
      beginData.options.publicKey,
    )
  const credential = await navigator.credentials.create({
    publicKey: creationOptions,
  })
  const finishResp = await FinishPasskeyRegistration(
    beginData.sessionToken,
    name,
    credential.toJSON(),
  )
  if (!finishResp.ok) {
    throw new Error('Failed to verify passkey')
  }
}
