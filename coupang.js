// api/coupang.js
const crypto = require('crypto');
const moment = require('moment');
const axios = require('axios');

const ACCESS_KEY = process.env.COUPANG_ACCESS_KEY;
const SECRET_KEY = process.env.COUPANG_SECRET_KEY;
const API_URL = "/v2/providers/affiliate_open_api/apis/openapi/v1/deeplink";
const DOMAIN = "https://api-gateway.tw.coupang.com";

function generateHmac(method, url, secretKey, accessKey) {
  const parts = url.split(/\?/);
  const [path, query = ''] = parts;
  const datetime = moment.utc().format('YYMMDD[T]HHmmss[Z]');
  const message = datetime + method + path + query;
  const signature = crypto.createHmac('sha256', secretKey).update(message).digest('hex');
  return `CEA algorithm=HmacSHA256, access-key=${accessKey}, signed-date=${datetime}, signature=${signature}`;
}

module.exports = async (req, res) => {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const { coupangUrls } = req.body;
    if (!coupangUrls || !Array.isArray(coupangUrls) || coupangUrls.length === 0) {
      return res.status(400).json({ error: '缺少 coupangUrls' });
    }

    console.log('📤 收到請求，轉換網址:', coupangUrls[0]);
    const authorization = generateHmac('POST', API_URL, SECRET_KEY, ACCESS_KEY);

    const response = await axios({
      method: 'POST',
      url: DOMAIN + API_URL,
      headers: {
        'Authorization': authorization,
        'Content-Type': 'application/json',
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
      },
      data: { coupangUrls }
    });

    console.log('✅ 轉換成功:', response.data?.data?.[0]?.shortenUrl);
    res.status(200).json(response.data);

  } catch (error) {
    console.error('❌ Proxy 錯誤:', error.response?.data || error.message);
    res.status(error.response?.status || 500).json({
      error: 'Proxy 呼叫失敗',
      detail: error.response?.data || error.message
    });
  }
};