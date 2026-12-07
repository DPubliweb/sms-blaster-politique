// eslint-disable-next-line no-control-regex
const isUnicode = text => /[^\u0000-\u00ff|^€\[\]~\\]/.test(text);

// Normalize common copy/paste punctuation before choosing the SMS encoding.
const normalizeSmsText = text => String(text)
  .replace(/[\u2018\u2019\u201A\u201B\u02BC\uFF07]/g, "'")
  .replace(/\u2026/g, '...');

const sendSms = (from, to, text, apiKey, apiSecret, apiUrl, campaignName, axios) => {
  // Determine proper type to send as
  const normalizedText = normalizeSmsText(text);
  const type = isUnicode(normalizedText) ? 'unicode' : 'text';

  // Constructing the API Request Body
  const body = {
    api_key: apiKey,
    api_secret: apiSecret,
    from,
    to,
    text: normalizedText,
    type,
    'client-ref': campaignName,
  };

  return axios.post(apiUrl, body)
    .then((response) => {
      const { data } = response;
      return Promise.resolve(data);
    })
    .catch((error) => {
      // Check for 429: Too Many Requests
      if (error.response != null && error.response.status === 429) {
        console.log('Too many request (429) detected, put back into queue');

        // Recursively call self, to put request back into queue
        return sendSms(from, to, text, apiKey, apiSecret, apiUrl, campaignName, axios);
      }

      console.error(error.message);
      console.error(error);
      return Promise.reject(error);
    });
};

module.exports = {
  sendSms,
};
