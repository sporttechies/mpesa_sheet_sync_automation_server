exports.show = (req, res) => res.json({ email: req.user.email, googleConnected: !!req.user.google_token_enc,
  sheetUrl: req.user.sheet_id ? `https://docs.google.com/spreadsheets/d/${req.user.sheet_id}` : null });
