export const translateText = async (req, res) => {
  try {
    const { text, from = 'auto', to = 'en' } = req.body;

    if (!text || !text.trim()) {
      return res.status(400).json({ success: false, message: 'Text is required for translation.' });
    }

    // Attempt 1: Google Translate GTX public endpoint
    try {
      const gtxUrl = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=${encodeURIComponent(from)}&tl=${encodeURIComponent(to)}&dt=t&q=${encodeURIComponent(text)}`;
      const response = await fetch(gtxUrl, {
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
    } catch (gErr) {
      console.warn('Google GTX error, trying MyMemory fallback...', gErr.message);
    }

    // Attempt 2: MyMemory API fallback
    try {
      const myMemoryUrl = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(text)}&langpair=${encodeURIComponent(from)}|${encodeURIComponent(to)}`;
      const mmRes = await fetch(myMemoryUrl);
      if (mmRes.ok) {
        const mmData = await mmRes.json();
        if (mmData?.responseData?.translatedText) {
          return res.json({
            success: true,
            translatedText: mmData.responseData.translatedText,
            from,
            to,
            service: 'mymemory',
          });
        }
      }
    } catch (mmErr) {
      console.warn('MyMemory fallback error:', mmErr.message);
    }

    return res.status(502).json({
      success: false,
      message: 'Translation services temporarily unavailable.',
    });
  } catch (error) {
    console.error('Translate controller error:', error);
    return res.status(500).json({
      success: false,
      message: error.message || 'Server error during translation.',
    });
  }
};
