import md5 from 'md5';

export function buildSignText(params, key) {
  const pairs = Object.keys(params)
    .filter((k) => params[k] !== undefined && params[k] !== null && params[k] !== '' && k !== 'sign' && k !== 'sign_type')
    .sort((a, b) => (a > b ? 1 : -1))
    .map((k) => `${k}=${params[k]}`);

  return `${pairs.join('&')}${key}`;
}

export function signParams(params, key) {
  // Most payment gateways based on PHP md5() expect lowercase hex.
  return md5(buildSignText(params, key)).toLowerCase();
}

export function signParamsLegacyKeyEq(params, key) {
  const pairs = Object.keys(params)
    .filter((k) => params[k] !== undefined && params[k] !== null && params[k] !== '' && k !== 'sign' && k !== 'sign_type')
    .sort((a, b) => (a > b ? 1 : -1))
    .map((k) => `${k}=${params[k]}`);
  return md5(`${pairs.join('&')}&key=${key}`).toLowerCase();
}

export function verifySign(params, key, remoteSign) {
  const remote = String(remoteSign || '').toLowerCase();
  const modern = signParams(params, key).toLowerCase();
  const legacy = signParamsLegacyKeyEq(params, key).toLowerCase();
  return remote === modern || remote === legacy;
}
