import { buildSignText, signParams } from '../utils/paymentSign.js';

const key = process.env.PAY_KEY || '';
const params = {
  pid: process.env.PAY_MCH_ID || '1000',
  type: 'alipay',
  out_trade_no: '20260219145553203782',
  notify_url: 'http://localhost:3000/api/payments/notify',
  return_url: 'http://localhost:5173/result',
  name: 'Steam 100元充值卡',
  money: '100.00',
  param: '110',
};

console.log('Sign String:\n' + buildSignText(params, key));
console.log('Sign:\n' + signParams(params, key));
