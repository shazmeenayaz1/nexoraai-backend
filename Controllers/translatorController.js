export const translateText = async (req, res) => {
  try {
    const { text, from = 'auto', to = 'en' } = req.body || {};

    if (typeof text !== 'string' || !text.trim()) {
      return res.status(400).json({ success: false, message: 'Text is required for translation.' });
    }
    const language = /^[a-z]{2,8}(?:-[a-z0-9]{2,8}){0,3}$/i;
    if (typeof from !== 'string' || typeof to !== 'string' || !language.test(from) || !language.test(to)) {
      return res.status(400).json({ success: false, message: 'Invalid translation language.' });
    }
    if (Buffer.byteLength(text) > 15000) {
      return res.status(413).json({ success: false, message: 'Translate a shorter section of text.' });
    }

    // Attempt 1: Google Translate GTX public endpoint
    try {
      const gtxUrl = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=${encodeURIComponent(from)}&tl=${encodeURIComponent(to)}&dt=t&q=${encodeURIComponent(text)}`;
      const response = await fetch(gtxUrl, {
        signal: AbortSignal.timeout(8000),
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
        },
      });

      if (response.ok) {
        const data = await response.json();
        if (Array.isArray(data) && Array.isArray(data[0])) {
          const translatedText = data[0].map((item) => item[0]).filter(Boolean).join('');
          return res.json({
            success: true,
            translatedText,
            from,
            to,
            service: 'gtx',
          });
        }
      }
    } catch {
      // The secondary provider may be available when the primary times out.
    }

    // Attempt 2: MyMemory API fallback
    try {
      const myMemoryUrl = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(text)}&langpair=${encodeURIComponent(from)}|${encodeURIComponent(to)}`;
      const mmRes = await fetch(myMemoryUrl, { signal: AbortSignal.timeout(8000) });
      if (mmRes.ok) {
        const mmData = await mmRes.json();
        if (Number(mmData?.responseStatus) === 200 && mmData?.responseData?.translatedText) {
          return res.json({
            success: true,
            translatedText: mmData.responseData.translatedText,
            from,
            to,
            service: 'mymemory',
          });
        }
      }
    } catch {
      // Both providers failed.
    }

    return res.status(502).json({
      success: false,
      message: 'Translation services temporarily unavailable.',
    });
  } catch (error) {
    console.error('Translate controller error:', error.code || error.name);
    return res.status(500).json({
      success: false,
      message: 'Server error during translation.',
    });
  }
};
