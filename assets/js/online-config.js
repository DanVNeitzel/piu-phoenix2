/* Set the public HTTPS signaling service here before publishing on Pages.
 * This is a public URL, never an API key. Players do not enter server addresses.
 * For local testing, iniciar-online.cmd serves the site and queue on port 8766.
 */
(function(root){
  const publicSignalingUrl='https://piu-phoenix2.onrender.com';
  const local=['localhost','127.0.0.1','[::1]'].includes(location.hostname)&&location.port==='8766';
  root.PIU_ONLINE_SIGNALING_URL??=local?location.origin:publicSignalingUrl;
  // Optional deployment overrides (set BEFORE this script, never store shared secrets):
  // PIU_WEBRTC_ICE_SERVERS: complete RTCIceServer[] override, including [] for LAN tests.
  // PIU_WEBRTC_ICE_CONFIG_URL: temporary-credential endpoint; '' disables fetching.
  // Default endpoint: /api/signaling/ice on the configured signaling origin.
  // PIU_WEBRTC_ICE_TRANSPORT_POLICY: 'all' (direct + TURN) or 'relay' for relay tests.
})(globalThis);
