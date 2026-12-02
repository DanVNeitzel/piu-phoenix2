/* Set the public HTTPS signaling service here before publishing on Pages.
 * This is a public URL, never an API key. Players do not enter server addresses.
 * For local testing, iniciar-online.cmd serves the site and queue on port 8766.
 */
(function(root){
  const publicSignalingUrl='https://piu-phoenix2.onrender.com';
  const local=['localhost','127.0.0.1','[::1]'].includes(location.hostname)&&location.port==='8766';
  root.PIU_ONLINE_SIGNALING_URL??=local?location.origin:publicSignalingUrl;
})(globalThis);
