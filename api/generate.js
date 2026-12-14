const MAX_IMAGE_BYTES = 1_150_000;

function decodeImage(value, field) {
  if (typeof value !== "string") throw new Error(field + " tidak valid.");
  const match = value.match(/^data:(image\\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/);
  if (!match) throw new Error(field + " harus berupa JPG, PNG, atau WEBP.");
  const bytes = Buffer.from(match[2], "base64");
  if (!bytes.length || bytes.length > MAX_IMAGE_BYTES) {
    throw new Error(field + " terlalu besar. Pilih foto yang lebih kecil.");
  }
  return { bytes, mime: match[1], ext: match[1] === "image/png" ? "png" : match[1] === "image/webp" ? "webp" : "jpg" };
}

module.exports = async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "Gunakan metode POST." });
  const key = process.env.OPENAI_API_KEY;
  if (!key) return res.status(503).json({ error: "OPENAI_API_KEY belum dipasang di Vercel. Buka Project Settings > Environment Variables." });

  try {
    const body = req.body || {};
    const source = decodeImage(body.image, "Foto sumber");
    const form = new FormData();
    form.append("model", "gpt-image-2.5-sunburst");
    form.append("prompt", String(body.prompt || "Edit foto menjadi pas foto studio profesional. Pertahankan identitas orang dalam foto sumber.").slice(0, 30000));
    form.append("quality", "high");
    form.append("output_format", "png");
    form.append("background", "opaque");
    const allowedSizes = ["1024x1536", "1536x1024", "1024x1024"];
    form.append("size", allowedSizes.includes(body.size) ? body.size : "1024x1536");
    form.append("image[]", new Blob([source.bytes], { type: source.mime }), "foto-sumber." + source.ext);

    if (body.referenceImage) {
      const reference = decodeImage(body.referenceImage, "Foto referensi");
      form.append("image[]", new Blob([reference.bytes], { type: reference.mime }), "foto-referensi." + reference.ext);
    }

    const response = await fetch("https://api.openai.com/v1/images/edits", {
      method: "POST",
      headers: { Authorization: "Bearer " + key },
      body: form
    });
    const result = await response.json();

    if (!response.ok) {
      const message = result && result.error && result.error.message ? result.error.message : "Permintaan AI gagal.";
      return res.status(response.status >= 500 ? 502 : response.status).json({ error: message });
    }
    const image = result && result.data && result.data[0] && result.data[0].b64_json;
    if (!image) return res.status(502).json({ error: "AI tidak mengembalikan gambar." });

    return res.status(200).json({
      image: "data:image/png;base64," + image,
      model: result.model || "gpt-image-2.5-sunburst",
      revisedPrompt: result.data[0].revised_prompt || null
    });
  } catch (error) {
    return res.status(400).json({ error: error.message || "Terjadi kesalahan saat memproses foto." });
  }
};
